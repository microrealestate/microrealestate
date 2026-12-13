import {
  Collections,
  logger,
  type Middlewares,
  ServiceError
} from '@microrealestate/common';
import { type API, isValidDue } from '@microrealestate/shared';
import { toLeaseData, toLeaseDoc } from './frontdata';

async function _leaseUsedByTenant(
  realm: NonNullable<Express.Request['realm']>
): Promise<Set<string>> {
  const tenants = await Collections.Tenant.find(
    { realmId: realm._id },
    { realmId: 1, leaseId: 1 }
  ).lean();
  return tenants.reduce((acc, { leaseId }) => {
    acc.add(String(leaseId));
    return acc;
  }, new Set<string>());
}

export const add: Middlewares.AsyncRequestHandler<
  API.Landlord.Lease.PostAddLease.RequestParams,
  API.Landlord.Lease.PostAddLease.ResponseBody,
  API.Landlord.Lease.PostAddLease.RequestBody
> = async (req, res) => {
  const lease = req.body;
  if (!lease.name) {
    logger.error('missing lease name');
    throw new ServiceError('missing fields', 422);
  }

  const realm = req.realm;
  if (!realm) throw new ServiceError('Realm not found', 500);

  if (!isValidDue(toLeaseDoc(lease))) {
    logger.error('invalid lease due date');
    throw new ServiceError('invalid due date', 422);
  }

  const dbLease = new Collections.Lease({
    ...toLeaseDoc(lease),
    active: !!lease.active && !!lease.numberOfTerms && !!lease.rentFrequency,
    realmId: realm._id
  });
  const savedLease = await dbLease.save();
  const setOfUsedLeases = await _leaseUsedByTenant(realm);
  res.json(
    toLeaseData(
      savedLease.toObject(),
      setOfUsedLeases.has(String(savedLease._id))
    )
  );
};

export const update: Middlewares.AsyncRequestHandler<
  API.Landlord.Lease.PutUpdateLease.RequestParams,
  API.Landlord.Lease.PutUpdateLease.ResponseBody,
  API.Landlord.Lease.PutUpdateLease.RequestBody
> = async (req, res) => {
  const realm = req.realm;
  if (!realm) throw new ServiceError('Realm not found', 500);

  const leaseId = req.params.id;
  const { _id, ...lease } = req.body;

  if (!lease.name) {
    logger.error('missing lease name');
    throw new ServiceError('missing fields', 422);
  }

  if (lease.active === undefined) {
    lease.active = (lease.numberOfTerms ?? 0) > 0 && !!lease.rentFrequency;
  }

  const setOfUsedLeases = await _leaseUsedByTenant(realm);

  let updatedLease: Partial<API.Landlord.Lease.PutUpdateLease.RequestBody> =
    lease;
  if (setOfUsedLeases.has(leaseId)) {
    updatedLease = {};
    if (lease.name) {
      updatedLease.name = lease.name;
    }
    if (lease.description) {
      updatedLease.description = lease.description;
    }
    if (lease.active !== undefined) {
      updatedLease.active = lease.active;
    }
    if (lease.autoRenew !== undefined) {
      updatedLease.autoRenew = lease.autoRenew;
    }
    if (lease.stepperMode !== undefined) {
      updatedLease.stepperMode = lease.stepperMode;
    }
    if (lease.dueDay !== undefined) {
      updatedLease.dueDay = lease.dueDay;
    }
    if (lease.dueMonth !== undefined) {
      updatedLease.dueMonth = lease.dueMonth;
    }
    if (lease.avoidWeekend !== undefined) {
      updatedLease.avoidWeekend = lease.avoidWeekend;
    }
  }

  const storedLease = await Collections.Lease.findOne({
    realmId: realm._id,
    _id: leaseId
  }).lean();
  if (!storedLease) {
    throw new ServiceError('lease not found', 404);
  }
  const leaseDoc = toLeaseDoc(updatedLease);
  if (!isValidDue({ ...storedLease, ...leaseDoc })) {
    logger.error('invalid lease due date');
    throw new ServiceError('invalid due date', 422);
  }

  const dbLease = await Collections.Lease.findOneAndUpdate(
    {
      realmId: realm._id,
      _id: leaseId
    },
    { ...leaseDoc, realmId: realm._id },
    { new: true, runValidators: true }
  ).lean();

  if (!dbLease) {
    throw new ServiceError('lease not found', 404);
  }

  res.json(toLeaseData(dbLease, setOfUsedLeases.has(String(dbLease._id))));
};

export const remove: Middlewares.AsyncRequestHandler<
  API.Landlord.Lease.DeleteRemoveLease.RequestParams,
  API.Landlord.Lease.DeleteRemoveLease.ResponseBody,
  API.Landlord.Lease.DeleteRemoveLease.RequestBody
> = async (req, res) => {
  const realm = req.realm;
  if (!realm) throw new ServiceError('Realm not found', 500);

  const leaseIds = req.params.ids.split(',') || [];

  if (!leaseIds.length) {
    logger.error('missing lease ids');
    throw new ServiceError('missing fields', 422);
  }

  const setOfUsedLeases = await _leaseUsedByTenant(realm);
  if (leaseIds.some((leaseId) => setOfUsedLeases.has(leaseId))) {
    logger.error('lease used by tenants and cannot be removed');
    throw new ServiceError('missing fields', 422);
  }

  const leases = await Collections.Lease.find({
    realmId: realm._id,
    _id: { $in: leaseIds }
  })?.lean();

  if (!leases.length) {
    throw new ServiceError('lease not found', 404);
  }

  const templates = await Collections.Template.find({
    realmId: realm._id,
    relatesTo: { $in: leaseIds }
  })?.lean();

  const templateIdsToRemove = templates
    .filter(({ relatesTo }) => relatesTo.length <= 1)
    .reduce(
      (acc, { _id }) => {
        acc.push(_id);
        return acc;
      },
      [] as (typeof templates)[number]['_id'][]
    );

  const session = await Collections.startSession();
  session.startTransaction();
  try {
    await Promise.all([
      Collections.Lease.deleteMany({
        _id: { $in: leaseIds },
        realmId: realm._id
      }),
      Collections.Template.deleteMany({
        _id: { $in: templateIdsToRemove },
        realmId: realm._id
      }),
      Collections.Template.updateMany(
        {
          realmId: realm._id,
          relatesTo: { $in: leaseIds }
        },
        {
          $pull: { relatesTo: { $in: leaseIds } }
        }
      )
    ]);
    await session.commitTransaction();
  } catch (error) {
    await session.abortTransaction();
    throw new ServiceError(error, 500);
  } finally {
    session.endSession();
  }
  res.sendStatus(200);
};

export const all: Middlewares.AsyncRequestHandler<
  API.Landlord.Lease.GetAllLeases.RequestParams,
  API.Landlord.Lease.GetAllLeases.ResponseBody,
  API.Landlord.Lease.GetAllLeases.RequestBody
> = async (req, res) => {
  const realm = req.realm;
  if (!realm) throw new ServiceError('Realm not found', 500);

  const setOfUsedLeases = await _leaseUsedByTenant(realm);
  const dbLeases = await Collections.Lease.find({ realmId: realm._id })
    .sort({
      name: 1
    })
    .lean();

  res.json(
    dbLeases.map((dbLease) =>
      toLeaseData(dbLease, setOfUsedLeases.has(String(dbLease._id)))
    )
  );
};

export const one: Middlewares.AsyncRequestHandler<
  API.Landlord.Lease.GetOneLease.RequestParams,
  API.Landlord.Lease.GetOneLease.ResponseBody,
  API.Landlord.Lease.GetOneLease.RequestBody
> = async (req, res) => {
  const realm = req.realm;
  if (!realm) throw new ServiceError('Realm not found', 500);

  const leaseId = req.params.id;

  const dbLease = await Collections.Lease.findOne({
    _id: leaseId,
    realmId: realm._id
  }).lean();

  if (!dbLease) {
    throw new ServiceError('lease not found', 404);
  }

  const setOfUsedLeases = await _leaseUsedByTenant(realm);
  res.json(toLeaseData(dbLease, setOfUsedLeases.has(String(dbLease._id))));
};
