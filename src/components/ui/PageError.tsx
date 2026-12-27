import { Component, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Button, buttonClass } from "./Button";

/** The page's files are from a version no longer on the server (the site was updated while it was open), or didn't arrive. */
const isMissingFile = (e: unknown) => /dynamically imported module|Importing a module script|error loading|preload CSS/i.test(String(e));
const RELOADED = "reloaded-for-update";

function Message() {
  const { t } = useTranslation();
  const offline = !navigator.onLine;
  return (
    <div className="flex flex-col items-center px-4 py-16 text-center" role="alert">
      <p className="font-display text-[24px] font-bold text-text">{t("common.pageError")}</p>
      <p className="mt-1 max-w-sm text-[15px] text-text-2">{t(offline ? "common.offlineNeedsNet" : "common.pageErrorHint")}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button variant="primary" onClick={() => location.reload()}>
          {t("common.retry")}
        </Button>
        <Link to="/" className={buttonClass("secondary", "md")}>
          {t("notFound.home")}
        </Link>
      </div>
    </div>
  );
}

/** Around the page (the bars stay): an unexpected error shows what to do instead of an empty screen. `at`: another page starts afresh. `quiet`: for what opens over the page, which stays as it is. */
export class PageError extends Component<{ at: string; quiet?: boolean; children: ReactNode }, { failed: string | null }> {
  state = { failed: null as string | null };

  static getDerivedStateFromError() {
    return { failed: "" };
  }

  componentDidCatch(error: unknown) {
    this.setState({ failed: this.props.at });
    // An update: loading the page again brings the new files. Once a minute at most, so it can never go round in circles.
    const last = Number(sessionStorage.getItem(RELOADED) ?? 0);
    if (!this.props.quiet && isMissingFile(error) && navigator.onLine && Date.now() - last > 60_000) {
      sessionStorage.setItem(RELOADED, String(Date.now()));
      location.reload();
    }
  }

  componentDidUpdate() {
    if (this.state.failed && this.state.failed !== this.props.at) this.setState({ failed: null });
  }

  render() {
    return this.state.failed === null ? this.props.children : this.props.quiet ? null : <Message />;
  }
}
