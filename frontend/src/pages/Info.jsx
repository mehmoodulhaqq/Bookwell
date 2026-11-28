
import { Link, useLocation } from "react-router-dom";

const pages = {
  "/about": {
    title: "About Bookwell",
    intro: "A thoughtful place to discover your next great read.",
    sections: [
      ["Our bookstore", "Bookwell is an independent online bookstore built around making book discovery simple and enjoyable. Explore fiction, classics, fantasy, mystery, non-fiction, academic titles, and more."],
      ["Our approach", "We aim to make browsing clear, book information useful, and ordering straightforward. Our catalogue and store information will continue to grow as the bookstore develops."]
    ]
  },
  "/contact": {
    title: "Contact Us",
    intro: "We're here to help with questions about books, orders, and your shopping experience.",
    sections: [
      ["Order support", "For an order question, keep your order number nearby so the store team can identify the purchase."],
      ["Getting in touch", "The store's official email address, phone number, and support hours should be added here before the website goes live. Until those details are configured, please use the contact details provided by the bookstore directly."]
    ]
  },
  "/faq": {
    title: "Frequently Asked Questions",
    intro: "Quick answers to common bookstore questions.",
    sections: [
      ["Do I need an account to browse?", "No. You can browse the catalogue as a guest. An account is needed for account-based features such as saved addresses and order history."],
      ["How can I find a book?", "Use the search bar to search by title, author, ISBN, or publisher. You can also browse categories and use the catalogue filters."],
      ["Which payment methods are available?", "Available payment methods will be shown during checkout. The store should publish its confirmed payment options before launch."],
      ["How can I track an order?", "When order tracking is enabled, sign in and open My Orders to view the latest available order status."],
      ["Can I return a book?", "Return eligibility depends on the store's published return policy. Please review the Returns Policy before placing an order."]
    ]
  },
  "/shipping": {
    title: "Shipping Policy",
    intro: "Information about the delivery of Bookwell orders.",
    sections: [
      ["Delivery coverage", "The delivery areas supported by the bookstore will be shown or confirmed during checkout."],
      ["Delivery charges and times", "Any delivery fee and estimated delivery time should be displayed during checkout before an order is placed. Estimates may vary by destination and courier."],
      ["Order updates", "Keep your order number available when contacting the store about a delayed or missing delivery."]
    ],
    notice: "This is a starter policy page. Confirm delivery areas, courier arrangements, fees, and delivery estimates with the store before publishing."
  },
  "/returns": {
    title: "Returns & Refunds",
    intro: "Please review the store's return conditions before placing an order.",
    sections: [
      ["Damaged or incorrect items", "If an order arrives damaged or contains the wrong item, contact the bookstore promptly and keep the packaging and order details available."],
      ["Return eligibility", "The bookstore must define which conditions qualify for a return, the request window, and any exclusions."],
      ["Refunds", "Approved refunds should be processed using the method and timeframe confirmed by the bookstore."]
    ],
    notice: "This is a starter policy page, not a finalized legal policy. The store owner must confirm return windows, eligibility, shipping responsibility, and refund procedures before launch."
  },
  "/privacy": {
    title: "Privacy Policy",
    intro: "This page explains how customer information should be handled by the bookstore.",
    sections: [
      ["Information collected", "The store may collect information needed to create accounts, process orders, deliver purchases, and respond to customer enquiries."],
      ["How information is used", "Customer information should be used only for legitimate store operations, order communication, account services, and legal obligations."],
      ["Security and sharing", "Access to customer information should be restricted. Information should only be shared with service providers when necessary to operate the store or fulfil an order, or when legally required."],
      ["Your choices", "Customers should be provided with a way to request help with their account information or privacy questions through the store's confirmed contact channel."]
    ],
    notice: "This is a general starter outline, not legal advice. Replace it with a policy reviewed for the store's actual data practices and applicable laws before launch."
  },
  "/terms": {
    title: "Terms & Conditions",
    intro: "These terms describe the basic rules for using the Bookwell website.",
    sections: [
      ["Website information", "Book descriptions, prices, availability, and images are provided to help customers make informed choices. Product availability and prices may change before an order is confirmed."],
      ["Orders", "An order is subject to the store's confirmation and the availability of the selected items. The final payable amount should be shown before the customer places the order."],
      ["Acceptable use", "Customers must use the website lawfully and must not attempt to disrupt, misuse, or gain unauthorized access to the service."]
    ],
    notice: "This is a starter terms page, not a finalized contract. The store owner should review it and add the actual sales, cancellation, liability, and governing-law terms before launch."
  }
};

function Info() {
  const { pathname } = useLocation();
  const page = pages[pathname.replace(/\/$/, "")] || pages["/about"];

  return (
    <main className="mx-auto my-7 mb-16 w-[calc(100%-36px)] max-w-[900px] text-text min-[601px]:mt-[42px]">

      <header>
        <h1>{page.title}</h1>
        <p className="mt-3 text-base leading-7 text-text-muted">{page.intro}</p>
      </header>

      <div className="mt-8 grid gap-6">
        {page.sections.map(([heading, body]) => (
          <section className="border-b border-gray-200 pb-[22px]" key={heading}>
            <h2 className="mb-2 text-lg">{heading}</h2>
            <p className="leading-7 text-text-muted">{body}</p>
          </section>
        ))}
      </div>

      {page.notice && <p className="mt-7 border-l-[3px] border-amber-600 bg-gray-50 px-4 py-3.5 text-sm leading-7" role="note">{page.notice}</p>}

      <Link className="mt-7 inline-block font-bold text-brand" to="/">Back to Home</Link>
    </main>
  );
}

export default Info;
