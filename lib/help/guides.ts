/** Quick-guide content for /help/<slug>. Kept as data so every guide shares one layout. */

export type GuideSection = {
  heading: string;
  body?: string;
  bullets?: string[];
  steps?: string[];
};

export type HelpGuide = {
  slug: string;
  title: string;
  intro: string;
  readTime: string;
  sections: GuideSection[];
  related: string[];
};

export const HELP_GUIDES: HelpGuide[] = [
  {
    slug: "getting-started",
    title: "Getting Started",
    intro: "Learn what ESTIMO does, how the workspace is arranged and how to get your first estimate out.",
    readTime: "3 min read",
    sections: [
      {
        heading: "What ESTIMO does",
        body: "ESTIMO turns a building's rooms into a priced electrical take-off for the Ghana market. You choose a building type, confirm the spaces and points, add any high-draw appliances, and the app calculates cable, containment, accessories, boards and the total at live catalogue prices.",
      },
      {
        heading: "Your workspace",
        bullets: [
          "Dashboard — a summary of your estimates, projects and total value.",
          "Estimates — the estimates you have saved on this device and, when signed in, to your account.",
          "Saved Projects — reopen a finished estimate, re-price it or download the PDF.",
          "Price Catalogue — search current material prices before you commit to a quote.",
          "New Estimate — the four-step wizard for a new job.",
        ],
      },
      {
        heading: "Make your first estimate",
        steps: [
          "Open New Estimate from the sidebar.",
          "Pick the building type that matches the job; the closest template and its rooms load automatically.",
          "Check the room sizes and light/socket counts, then continue through Special Loads.",
          "Review the total, open the itemized bill if you want to edit materials, then save or download the PDF.",
        ],
      },
      {
        heading: "Where your work lives",
        body: "Drafts and saved estimates belong to the account that created them when you are signed in, and to this browser when you are a guest. Signing in adopts work you built as a guest, so nothing is lost.",
      },
    ],
    related: ["creating-an-estimate", "materials-and-cost"],
  },
  {
    slug: "creating-an-estimate",
    title: "Creating an Estimate",
    intro: "Follow the four steps from an empty job to a priced, downloadable estimate.",
    readTime: "4 min read",
    sections: [
      {
        heading: "Step 1 — Project Details",
        body: "Choose the project type, then a template. The template decides the starting rooms and their dimensions. Pick the specification (Economy, Standard or Premium) and where the distribution board sits. The Quick Space Setup table lets you rename rooms, change lengths and widths, and adjust light and socket counts before you continue.",
      },
      {
        heading: "Step 2 — Spaces & Points",
        body: "Each room is shown with its dimensions and the points ESTIMO derives from the rule set: lights, sockets, fans and switches. Change a dimension and the points recalculate immediately; Add Space creates another room you can size.",
      },
      {
        heading: "Step 3 — Special Loads",
        body: "Add appliances that need their own circuit, such as air conditioners, water heaters, cookers, pumps or an EV charger. ESTIMO sizes the circuit, cable and protection from the load's rating and route.",
      },
      {
        heading: "Step 4 — Estimate & Materials",
        body: "The total is priced from the same itemized bill the rest of the app uses. Open the itemized bill to edit materials, add custom lines or remove items, then download the PDF. The PDF follows the currency picked in the header.",
      },
      {
        heading: "Saving and sharing",
        bullets: [
          "Save Estimate keeps the project under Saved Projects and syncs it when you are signed in.",
          "The PDF is a planning take-off, not a quotation; labour is quoted separately.",
          "A saved estimate can be reopened and re-priced at today's catalogue at any time.",
        ],
      },
    ],
    related: ["special-loads", "materials-and-cost"],
  },
  {
    slug: "special-loads",
    title: "Configuring Special Loads",
    intro: "Add ACs, heaters, pumps and other high-draw appliances so their circuits, cable and protection are priced.",
    readTime: "3 min read",
    sections: [
      {
        heading: "What counts as a special load",
        bullets: [
          "Air conditioners and heat pumps",
          "Water heaters, cookers and other fixed appliances",
          "Water pumps, gate motors and EV chargers",
          "Any appliance the client wants on a dedicated circuit",
        ],
      },
      {
        heading: "Adding a load",
        body: "On the Special Loads step, tick the appliance. ESTIMO creates a load on the plan and assigns it to the room it serves, then sizes its circuit from the load's rating, phase and cable route.",
      },
      {
        heading: "How sizing works",
        body: "The rule set picks a cable size and breaker from the load current, run length and installation method, then adds the isolator, containment and protection the circuit needs. The itemized bill shows those materials as priced lines.",
      },
      {
        heading: "Provisional vs verified",
        body: "A load starts provisional: ESTIMO uses sensible defaults until you confirm the manufacturer's cable size and breaker rating. Once those are confirmed the load is marked verified and the bill uses the confirmed values.",
      },
      {
        heading: "A note on ACs",
        body: "Homes seed an air conditioner for each bedroom and living area so the estimate reflects how the house will actually be used. Remove any you do not need on the Special Loads step.",
      },
    ],
    related: ["creating-an-estimate", "materials-and-cost"],
  },
  {
    slug: "materials-and-cost",
    title: "Understanding Materials and Cost",
    intro: "See how room dimensions become quantities, and how those quantities become the total.",
    readTime: "3 min read",
    sections: [
      {
        heading: "The quantity engine",
        body: "The ESTIMO-GH-QTY rule set converts rooms and points into measurable work: cable runs per point, containment, boxes, switches, circuit ways and board size. The result is an engineering quantity, before any purchasing rules are applied.",
      },
      {
        heading: "Catalogue prices",
        body: "Each material is priced from the live catalogue. Unit prices are per metre, per length, each or per pack as the catalogue defines. If the catalogue changes, saved estimates re-price at the new price when you reopen them.",
      },
      {
        heading: "Waste and pack rounding",
        bullets: [
          "Cable and containment carry a waste allowance before rounding.",
          "Items sold in packs are rounded up to whole packs, so the purchase quantity is what you actually buy.",
          "The bill shows the priced quantity, not a theoretical fraction.",
        ],
      },
      {
        heading: "What the total includes",
        body: "The estimate covers materials only: cable, conduit, boxes, accessories, boards, protection and earthing. Labour, transport and profit are not included, and catalogues prices are planning figures rather than supplier quotations.",
      },
      {
        heading: "Currency",
        body: "All estimates are stored in cedis. The header currency picker converts every price for display using the daily GHS rate; the document stays in cedis internally, so changing currency never changes what the estimate is worth.",
      },
    ],
    related: ["creating-an-estimate", "getting-started"],
  },
  {
    slug: "contact-support",
    title: "Contact Support",
    intro: "Get help from the ESTIMO team by phone, and find answers faster with the details below.",
    readTime: "1 min read",
    sections: [
      {
        heading: "Call us",
        body: "Support is available on +233 26 400 5400, Monday to Saturday, 8:00am – 6:00pm Ghana time. Have your estimate name or code ready so we can find it quickly.",
      },
      {
        heading: "Before you call",
        bullets: [
          "Which screen you were on (Dashboard, New Estimate, itemized bill, saved project).",
          "The estimate name or the short EST-code shown on the project card.",
          "What you expected to see and what appeared instead.",
          "Your browser and whether you were signed in.",
        ],
      },
      {
        heading: "Common fixes",
        bullets: [
          "Prices look out of date: reopen the estimate to re-price at the current catalogue.",
          "Currency looks wrong: check the picker at the bottom of the sidebar.",
          "A saved estimate is missing: make sure you are signed in to the account that saved it.",
          "PDF shows a different total: the PDF is generated from the itemized bill at the moment you download it.",
        ],
      },
    ],
    related: ["getting-started", "materials-and-cost"],
  },
];

export function guideBySlug(slug: string): HelpGuide | undefined {
  return HELP_GUIDES.find((guide) => guide.slug === slug);
}
