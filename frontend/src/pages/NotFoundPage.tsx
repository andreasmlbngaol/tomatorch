import { Link } from "react-router-dom";
import { buttonClass } from "../components/ui/classes";

function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-6 text-center">
      <p className="text-sm font-medium text-primary">404</p>
      <h1 className="display-section mt-3">Halaman tidak ditemukan</h1>
      <p className="body-lead mt-3 max-w-md">
        Alamat yang kamu buka tidak tersedia. Kembali ke beranda untuk melanjutkan.
      </p>

      <Link to="/dashboard" className={`${buttonClass("primary", "lg")} mt-7`}>
        Kembali ke beranda
      </Link>
    </div>
  );
}

export default NotFoundPage;
