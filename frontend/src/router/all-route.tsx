import { BrowserRouter, Routes, Route } from "react-router-dom";
import Dashboard from "../pages/Landing/dashboard";
import AuthSessionSync from "./auth-session-sync";

// this is for user side
import UserDashboard from "../pages/user-side/user-dashboard";
import UserRequestStock from "../pages/user-side/user-requeststock";
import UserRecordSale from "../pages/user-side/user-salerecord";
import UserMyBill from "../pages/user-side/user-mybill";

// this is for admin side
import AdminDashboard from "../pages/admin-side/admin-dashboard";
import AdminInvertery from "../pages/admin-side/admin-inventery";
import AdminRequests from "../pages/admin-side/admin-request";
import AdminOrders from "../pages/admin-side/admin-orders";
import AdminReports from "../pages/admin-side/admin-reports";
import AdminStore from "../pages/admin-side/admin-store";

const Allroute = () => {
  return (
    <>
      <BrowserRouter>
        <AuthSessionSync />
        <Routes>
          <Route path="/" element={<Dashboard />} />

          {/* this is user side dashboard */}
          <Route path="/user-dashboard" element={<UserDashboard />} />
          <Route path="/user-requeststock" element={<UserRequestStock />} />
          <Route path="/user-recordsale" element={<UserRecordSale />} />
          <Route path="/user-mybill" element={<UserMyBill />} />

          {/* this is admin side dashboard */}
          <Route path="/admin-dashboard" element={<AdminDashboard />} />
          <Route path="/admin-inventry" element={<AdminInvertery />} />
          <Route path="/admin-requests" element={<AdminRequests />} />
          <Route path="/admin-orders" element={<AdminOrders />} />
          <Route path="/admin-reports" element={<AdminReports />} />
          <Route path="/admin-store" element={<AdminStore />} />
        </Routes>
      </BrowserRouter>
    </>
  );
};

export default Allroute;
