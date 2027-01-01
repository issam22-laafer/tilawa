import type { TFunction } from "i18next";
import { toast } from "@/components/ui/Toast";

/** Shares the site's address, or copies it where the browser has no share sheet. */
export async function shareSite(t: TFunction) {
  const url = location.origin;
  if (navigator.share) return void (await navigator.share({ title: t("site.name"), url }).catch(() => {}));
  await navigator.clipboard.writeText(url);
  toast(t("common.copied"));
}
