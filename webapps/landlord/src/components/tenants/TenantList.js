import TenantListItem from './TenantListItem';

export default function TenantList({ tenants }) {
  return (
    <div className="grid gap-8 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
      {tenants.map((tenant) => (
        <TenantListItem key={tenant._id} tenant={tenant} />
      ))}
    </div>
  );
}
