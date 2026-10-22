import ResetPasswordClient from "./ResetPasswordClient";

export const metadata = {
  title: "Reset password — The Bite Tale",
  robots: { index: false, follow: false, nocache: true },
};

export default function ResetPasswordPage() {
  return (
    <div className="grid min-h-screen place-items-center bg-night px-4">
      <ResetPasswordClient />
    </div>
  );
}
