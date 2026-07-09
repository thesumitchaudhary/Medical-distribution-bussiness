import { BrowserRouter, Routes, Route } from "react-router-dom";
import Dashboard from "../pages/Landing/dashboard";
import UserDashboard from "../pages/user/dashboard/page";
import UserRequestStock from "../pages/user/request-stock/page";
import UserRecordSale from "../pages/user/record-sale/page";
import UserMyBill from "../pages/user/my-bill/page";

const Allroute = () => {
  return (
    <>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Dashboard />} />

          {/* this is user side dashboard */}
          <Route path="/user-dashboard" element={<UserDashboard />} />
          <Route path="/user-requeststock" element={<UserRequestStock />} />
          <Route path="/user-recordsale" element={<UserRecordSale />} />
          <Route path="/user-mybill" element={<UserMyBill />} />
        </Routes>
      </BrowserRouter>
    </>
  );
};

export default Allroute;
