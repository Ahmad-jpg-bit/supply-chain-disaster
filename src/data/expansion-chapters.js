// Expansion chapters (9–10), turns 33–40
// Included in the Core Game Pass (and legacy Full Access) — see data/packages.js.

export const EXPANSION_CHAPTERS = [
    {
        id: 'global_crisis_management',
        number: 9,
        title: 'Global Crisis Management',
        icon: 'warning',
        description: 'Port strikes, fuel surges, geopolitical rerouting — global crises test every assumption about your supply chain. When the world turns upside down, your contingency plans define whether you survive.',
        keyPoints: [
            'A port strike can halt a trade lane at short notice',
            'Fuel surcharges can raise shipping costs quickly',
            'Geopolitical disruptions require fast alternative corridor decisions',
            'Crisis contingency plans must be built before the crisis hits'
        ],
        realWorldExample: {
            electronics: 'A blocked shipping lane strands displays and chips in containers. A firm with a second route already priced and booked can switch sooner.',
            fmcg: 'In January 2024, after attacks on shipping in the Red Sea, Maersk said it would send vessels due to pass through it around the Cape of Good Hope instead, for the foreseeable future.',
            pharma: 'A port strike delays temperature-sensitive drug shipments. A firm that arranged air freight capacity in advance has an option the others must scramble for.'
        },
        // Entries with a source are real events; all others are shown as illustrative examples
        realWorldSource: {
            fmcg: { label: 'Al Jazeera, 5 January 2024', url: 'https://www.aljazeera.com/news/2024/1/5/shipping-giant-maersk-to-avoid-red-sea-routes-for-foreseeable-future' }
        },
        turnsRange: [33, 36],
        activeNodes: ['ship', 'warehouse', 'truck'],
        expansionOnly: true
    },
    {
        id: 'multi_regional_networks',
        number: 10,
        title: 'Multi-Regional Logistics Networks',
        icon: 'globe',
        description: 'The era of single-factory, single-country supply chains is ending. Building multi-regional networks — nearshoring, friend-shoring, distributed hubs — is how leading companies future-proof their operations.',
        keyPoints: [
            'Nearshoring reduces lead times but increases per-unit costs',
            'Regional distribution hubs shorten last-mile routes',
            'Customs automation is critical for cross-border speed',
            'Multi-regional networks require real-time end-to-end visibility'
        ],
        realWorldExample: {
            electronics: 'A phone maker adds assembly in a second country. It spreads tariff and disruption risk and gives up some economies of scale.',
            fmcg: 'A consumer goods firm serves each region from nearby plants and hubs, trading duplicated capacity for shorter routes.',
            pharma: 'A vaccine network uses central manufacturing, regional hubs and local last-mile partners, each with its own temperature and approval limits.'
        },
        turnsRange: [37, 40],
        activeNodes: ['supplier', 'factory', 'warehouse', 'truck', 'store'],
        expansionOnly: true
    }
];
