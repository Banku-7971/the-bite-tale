import SettingsForm from "./SettingsForm";
import { getSiteSettings } from "@/lib/settings";

export const metadata = { title: "Settings — Admin" };

export default async function AdminSettingsPage() {
  const settings = await getSiteSettings();
  return (
    <div>
      <h1 className="font-display text-3xl font-black">Settings</h1>
      <p className="mt-1 text-sm text-sand/60">
        Change anything here — phone, address, delivery charges, announcement.
        It goes live on the site by itself.
      </p>
      <SettingsForm initial={settings} />
    </div>
  );
}
