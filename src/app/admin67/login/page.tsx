import LoginForm from "./LoginForm";

export const metadata = {
  title: "Admin login — The Bite Tale",
  robots: { index: false, follow: false, nocache: true },
};

export const instant = false;

export default function AdminLoginPage() {
  return (
    <div className="grid min-h-screen place-items-center bg-night px-4">
      <LoginForm />
    </div>
  );
}
