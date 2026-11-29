import { BsReceipt } from 'react-icons/bs';
import {
  LuCircleUser,
  LuKeyRound,
  LuLayoutDashboard,
  LuListTodo,
  LuWallet
} from 'react-icons/lu';
import { RiContractLine } from 'react-icons/ri';

const leftMenuItems = [
  {
    key: 'dashboard',
    labelId: 'Dashboard',
    pathname: '/dashboard',
    Icon: LuLayoutDashboard
  },
  {
    key: 'todo',
    labelId: 'To do',
    pathname: '/todo',
    Icon: LuListTodo
  },
  {
    key: 'rents',
    labelId: 'Rents',
    pathname: '/rents',
    subPathnames: ['/payment/[tenantId]/[...param]'],
    Icon: BsReceipt
  },
  {
    key: 'properties',
    labelId: 'Properties',
    pathname: '/properties',
    Icon: LuKeyRound
  },
  {
    key: 'tenants',
    labelId: 'Tenants',
    pathname: '/tenants',
    Icon: LuCircleUser
  },
  {
    key: 'contracts',
    labelId: 'Contracts',
    pathname: '/settings/contracts',
    Icon: RiContractLine
  },
  {
    key: 'rentalactivity',
    labelId: 'Rental activity',
    pathname: '/rentalactivity/[year]',
    Icon: LuWallet
  }
];

export default leftMenuItems;
