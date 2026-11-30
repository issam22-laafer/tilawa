import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Field, Switch, TextToggle } from "@/components/ui/Controls";
import { useNumber } from "@/lib/format";
import { FIVE, usePrayerSettings } from "./prayerStore";
import { playAdhan, stopAdhan } from "./AdhanScheduler";

export function AdhanSettings() {
  const { t } = useTranslation();
  const { n } = useNumber();
  const p = usePrayerSettings();
  const [perm, setPerm] = useState(typeof Notification !== "undefined" ? Notification.permission : "denied");
  const [testing, setTesting] = useState(false);
  const supported = typeof Notification !== "undefined";
  const anyOn = FIVE.some((k) => p.adhan.enabled[k]);

  return (
    <div>
      <p className="border-b border-rule pb-4 text-[14px] text-muted">{t("adhan.onlyWhileOpen")}</p>
      {FIVE.map((k) => (
        <div key={k} className="border-b border-rule">
          <Switch
            checked={p.adhan.enabled[k]}
            onChange={(v) => p.set({ adhan: { ...p.adhan, enabled: { ...p.adhan.enabled, [k]: v } } })}
            label={t(`prayer.${k.toLowerCase()}`)}
          />
        </div>
      ))}
      <Field label={t("adhan.sound")}>
        <TextToggle
          label={t("adhan.sound")}
          value={p.adhan.sound}
          onChange={(v) => p.set({ adhan: { ...p.adhan, sound: v } })}
          options={[
            { value: "adhan-1", label: t("adhan.sound1") },
            { value: "adhan-2", label: t("adhan.sound2") },
            { value: "none", label: t("adhan.silent") },
          ]}
        />
        {p.adhan.sound !== "none" && (
          <button
            type="button"
            className="link mt-3 text-[14px]"
            onClick={() => {
              if (testing) {
                stopAdhan();
                setTesting(false);
              } else {
                playAdhan(p.adhan.sound, () => setTesting(false));
                setTesting(true);
              }
            }}
          >
            {testing ? t("adhan.stop") : t("adhan.preview")}
          </button>
        )}
      </Field>
      <Field label={t("adhan.remind")}>
        <TextToggle<number>
          label={t("adhan.remind")}
          value={p.adhan.remindBefore}
          onChange={(v) => p.set({ adhan: { ...p.adhan, remindBefore: v } })}
          options={[0, 5, 10, 15, 30].map((v) => ({ value: v, label: v ? t("player.minutesShort", { n: n(v) }) : t("player.repeatOff") }))}
        />
      </Field>
      <div className="py-4 text-[14px]">
        {!supported && <p className="text-muted">{t("adhan.noNotifications")}</p>}
        {supported && perm === "granted" && <p className="text-muted">{t("adhan.notificationsOn")}</p>}
        {supported && perm === "denied" && <p className="text-error">{t("adhan.notificationsBlocked")}</p>}
        {supported && perm === "default" && (anyOn || p.adhan.remindBefore > 0) && (
          <button type="button" className="link" onClick={async () => setPerm(await Notification.requestPermission())}>
            {t("adhan.allowNotifications")}
          </button>
        )}
      </div>
    </div>
  );
}
