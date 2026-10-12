import ResetPasswordClient from "./ResetPasswordClient";

export const metadata = { title: "Reset password — The Bite Tale" };

export default function ResetPasswordPage() {
  return (
    <div className="grid min-h-screen place-items-center bg-night px-4">
      <ResetPasswordClient />
    </div>
  );
}
