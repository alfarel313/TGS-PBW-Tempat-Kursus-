import React, { useEffect, useState } from "react";
import { Routes, Route, Navigate, useNavigate } from "react-router-dom";
import { login, logout, me, changePassword, getDashboard } from "./api";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import DashboardPage from "./pages/DashboardPage";
import ChangePasswordPage from "./pages/ChangePasswordPage";
import AdminMasterPage from "./pages/AdminMasterPage";
import PesertaKelasPage from "./pages/PesertaKelasPage";
import AdminPembayaranPage from "./pages/AdminPembayaranPage";
import PesertaPembayaranPage from "./pages/PesertaPembayaranPage";
import InstrukturKelasPage from "./pages/InstrukturKelasPage";
import PesertaMateriPage from "./pages/PesertaMateriPage";
import PesertaNilaiPage from "./pages/PesertaNilaiPage";
import PesertaSertifikatPage from "./pages/PesertaSertifikatPage";
import AdminSertifikatPage from "./pages/AdminSertifikatPage";
import PimpinanSertifikatPage from "./pages/PimpinanSertifikatPage";
import PimpinanLaporanPage from "./pages/PimpinanLaporanPage";

function routeForRole(peran) {
  const map = {
    Admin: "/admin",
    Pimpinan: "/pimpinan",
    Instruktur: "/instruktur",
    Peserta: "/peserta",
  };
  return map[peran] || "/login";
}

function Protected({ akun, allowed, children }) {
  if (!akun) return <Navigate to="/login" replace />;
  if (allowed && !allowed.includes(akun.peran)) {
    return <Navigate to={routeForRole(akun.peran)} replace />;
  }
  return children;
}

export default function App() {
  const [akun, setAkun] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    me()
      .then((d) => setAkun(d.akun))
      .catch(() => setAkun(null))
      .finally(() => setLoading(false));
  }, []);

  async function handleLogin(email, kataSandi) {
    const d = await login(email, kataSandi);
    setAkun(d.akun);
    navigate(routeForRole(d.akun.peran));
  }

  async function handleLogout() {
    await logout().catch(() => {});
    setAkun(null);
    navigate("/login");
  }

  async function handleChangePassword(lama, baru) {
    return changePassword(lama, baru);
  }

  if (loading) return <div className="center">Memuat...</div>;

  return (
    <Routes>
      <Route
        path="/login"
        element={
          akun ? <Navigate to={routeForRole(akun.peran)} replace /> : <LoginPage onLogin={handleLogin} />
        }
      />
      <Route
        path="/register"
        element={akun ? <Navigate to={routeForRole(akun.peran)} replace /> : <RegisterPage />}
      />
      {[
        { path: "/admin", peran: "Admin" },
        { path: "/pimpinan", peran: "Pimpinan" },
        { path: "/instruktur", peran: "Instruktur" },
        { path: "/peserta", peran: "Peserta" },
      ].map((r) => (
        <Route
          key={r.path}
          path={r.path}
          element={
            <Protected akun={akun} allowed={[r.peran]}>
              <DashboardPage
                akun={akun}
                peran={r.peran}
                onLogout={handleLogout}
                loadDashboard={() => getDashboard(r.peran)}
              />
            </Protected>
          }
        />
      ))}
      <Route
        path="/admin/master"
        element={
          <Protected akun={akun} allowed={["Admin"]}>
            <AdminMasterPage akun={akun} onLogout={handleLogout} />
          </Protected>
        }
      />
      <Route
        path="/admin/pembayaran"
        element={
          <Protected akun={akun} allowed={["Admin"]}>
            <AdminPembayaranPage akun={akun} onLogout={handleLogout} />
          </Protected>
        }
      />
      <Route
        path="/peserta/kelas"
        element={
          <Protected akun={akun} allowed={["Peserta"]}>
            <PesertaKelasPage akun={akun} onLogout={handleLogout} />
          </Protected>
        }
      />
      <Route
        path="/peserta/pembayaran"
        element={
          <Protected akun={akun} allowed={["Peserta"]}>
            <PesertaPembayaranPage akun={akun} onLogout={handleLogout} />
          </Protected>
        }
      />
      <Route
        path="/instruktur/kelas"
        element={
          <Protected akun={akun} allowed={["Instruktur"]}>
            <InstrukturKelasPage akun={akun} onLogout={handleLogout} />
          </Protected>
        }
      />
      <Route
        path="/peserta/materi"
        element={
          <Protected akun={akun} allowed={["Peserta"]}>
            <PesertaMateriPage akun={akun} onLogout={handleLogout} />
          </Protected>
        }
      />
      <Route
        path="/peserta/nilai"
        element={
          <Protected akun={akun} allowed={["Peserta"]}>
            <PesertaNilaiPage akun={akun} onLogout={handleLogout} />
          </Protected>
        }
      />
      <Route
        path="/peserta/sertifikat"
        element={
          <Protected akun={akun} allowed={["Peserta"]}>
            <PesertaSertifikatPage akun={akun} onLogout={handleLogout} />
          </Protected>
        }
      />
      <Route
        path="/admin/sertifikat"
        element={
          <Protected akun={akun} allowed={["Admin"]}>
            <AdminSertifikatPage akun={akun} onLogout={handleLogout} />
          </Protected>
        }
      />
      <Route
        path="/pimpinan/laporan"
        element={
          <Protected akun={akun} allowed={["Pimpinan"]}>
            <PimpinanLaporanPage akun={akun} onLogout={handleLogout} />
          </Protected>
        }
      />
      <Route
        path="/pimpinan/sertifikat"
        element={
          <Protected akun={akun} allowed={["Pimpinan"]}>
            <PimpinanSertifikatPage akun={akun} onLogout={handleLogout} />
          </Protected>
        }
      />
      <Route
        path="/ganti-kata-sandi"
        element={
          <Protected akun={akun}>
            <ChangePasswordPage akun={akun} onLogout={handleLogout} onSubmit={handleChangePassword} />
          </Protected>
        }
      />
      <Route path="*" element={<Navigate to={akun ? routeForRole(akun.peran) : "/login"} replace />} />
    </Routes>
  );
}
