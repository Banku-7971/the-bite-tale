import LoginForm from "./LoginForm";

export const metadata = {
  title: "Admin login — The Bite Tale",
  robots: { index: false, follow: false, nocache: true },
};

// Auth page reads the session/cookies via server actions, so it is allowed to
// block: opt out of instant-navigation + static-shell validation.
export const instant = false;

export default function AdminLoginPage() {
  return (
    <div className="grid min-h-screen place-items-center bg-night px-4">
      <LoginForm />
    </div>
  );
}
