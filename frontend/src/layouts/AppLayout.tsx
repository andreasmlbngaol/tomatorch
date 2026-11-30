import { Outlet } from "react-router-dom";
import Footer from "../components/layout/Footer";
import Topbar from "../components/layout/Topbar";

function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <Topbar />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-6 md:px-10 lg:px-16">
        <Outlet />
      </main>

      <Footer />
    </div>
  );
}

export default AppLayout;
