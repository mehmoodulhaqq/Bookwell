import { Link } from "react-router-dom";

function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t border-gray-200 bg-gray-50 text-text">
      <div className="mx-auto max-w-[1200px] px-5 pb-7 pt-9 sm:px-6 sm:pb-7 sm:pt-13">
        <div className="grid grid-cols-2 gap-x-5 gap-y-7 min-[481px]:gap-8 min-[801px]:grid-cols-[1.5fr_1fr_1fr_1fr] min-[801px]:gap-10">
          <div className="col-span-2 min-[801px]:col-span-1">
            <Link to="/" className="mb-3 inline-block text-2xl font-extrabold tracking-tight">
              Book<span className="text-brand">well</span>
            </Link>
            <p className="max-w-[300px] text-sm leading-7 text-text-muted">
              Discover stories, explore new ideas, and find your next favorite book. Welcome to Bookwell.
            </p>
          </div>

          <div>
            <h2 className="mb-4 text-base font-bold">Explore</h2>
            <ul className="flex list-none flex-col gap-2.5 p-0 text-sm text-text-muted [&_a]:transition-colors [&_a:hover]:text-brand">
              <li><Link to="/">Home</Link></li>
              <li><Link to="/shop">Shop All Books</Link></li>
              <li><Link to="/categories/fiction">Fiction</Link></li>
              <li><Link to="/categories/classics">Classics</Link></li>
              <li><Link to="/about">About Us</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="mb-4 text-base font-bold">Customer Service</h2>
            <ul className="flex list-none flex-col gap-2.5 p-0 text-sm text-text-muted [&_a]:transition-colors [&_a:hover]:text-brand">
              <li><Link to="/contact">Contact Us</Link></li>
              <li><Link to="/faq">FAQs</Link></li>
              <li><Link to="/shipping">Shipping Information</Link></li>
              <li><Link to="/returns">Returns</Link></li>
              <li><Link to="/account/orders">My Orders</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="mb-4 text-base font-bold">Policies</h2>
            <ul className="flex list-none flex-col gap-2.5 p-0 text-sm text-text-muted [&_a]:transition-colors [&_a:hover]:text-brand">
              <li><Link to="/privacy">Privacy Policy</Link></li>
              <li><Link to="/terms">Terms & Conditions</Link></li>
              <li><Link to="/shipping">Shipping Policy</Link></li>
              <li><Link to="/returns">Returns Policy</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start gap-2 border-t border-gray-200 pt-5 text-xs text-text-muted min-[481px]:mt-10 min-[481px]:flex-row min-[481px]:items-center min-[481px]:justify-between">
          <p>© {currentYear} Bookwell. All rights reserved.</p>
          <p>Made for readers.</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
