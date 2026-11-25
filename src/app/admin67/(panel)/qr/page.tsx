import { SITE_URL } from "@/lib/site";
import QrClient from "./QrClient";

export const metadata = { title: "Website QR — Admin" };

export default function QrPage() {
  const base = SITE_URL.replace(/\/+$/, "");

  return (
    <div>
      <h1 className="font-display text-3xl font-black">Website QR</h1>
      <p className="mt-1 max-w-2xl text-sm text-sand/85">
        Make a scannable code for the site — logo in the middle. Print it on
        bags, boxes, table cards and bills; scanning opens the website in the
        customer&apos;s camera.
      </p>

      <div className="mt-6">
        <QrClient
          defaultUrl={`${base}/`}
          presets={[
            { label: "Home", url: `${base}/` },
            { label: "Menu", url: `${base}/shop` },
          ]}
        />
      </div>
    </div>
  );
}
