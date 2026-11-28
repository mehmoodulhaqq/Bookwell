import { Link, useLocation } from "react-router-dom";

function NotFound() {
  const { pathname } = useLocation();

  return (
    <main className="grid min-h-[55vh] place-content-center justify-items-center px-5 py-12 text-center">
      <span className="text-[clamp(4rem,12vw,7rem)] font-extrabold leading-none text-brand" aria-hidden="true">404</span>
      <h1 className="mt-[18px] text-2xl font-bold">Page not found</h1>
      <p className="mt-2.5 max-w-[460px] leading-7 text-text-muted">
        The page you're looking for doesn't exist, may have moved, or is no longer available.
      </p>
      <p className="mt-2.5 break-all text-sm">Requested address: {pathname}</p>
      <Link className="mt-6 inline-block rounded-lg bg-brand px-5 py-3 font-bold text-white hover:bg-brand/90" to="/">
        Return to Home
      </Link>
    </main>
  );
}

export default NotFound;
