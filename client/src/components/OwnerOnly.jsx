// Only show the page if the owner has a login token, otherwise go to /login.
import { Navigate } from 'react-router';
import { getToken } from '../ownerApi.js';

export default function OwnerOnly({ children }) {
  return getToken() ? children : <Navigate to="/login" replace />;
}
