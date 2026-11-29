export const CHAPTERS = [
    {
        id: 'demand_forecasting',
        number: 1,
        title: 'Demand Forecasting & Inventory Basics',
        icon: 'chartUp',
        description: 'Every supply chain begins with a question: how much will customers want? Get it wrong, and you either drown in unsold stock or lose sales to empty shelves.',
        keyPoints: [
            'Forecasting uses historical data, trends, and market signals',
            'Over-ordering ties up cash and risks obsolescence',
            'Under-ordering loses sales and damages customer trust',
            'The goal is balancing service level with inventory cost'
        ],
        realWorldExample: {
            electronics: 'A new graphics card launches with no sales history of its own. A retailer that forecasts only from the previous model can miss badly; one that also reads pre-orders and early sell-through can correct sooner.',
            fmcg: 'A sudden stocking-up wave empties shelves. Sales history lags behind it, so a planner watches current point-of-sale data and asks whether people are using more or only buying earlier.',
            pharma: 'A new vaccine has no demand history. Planners build several scenarios from eligibility, approval timing and storage limits, then revise them as real uptake data arrives.'
        },
        turnsRange: [1, 4],
        activeNodes: ['warehouse', 'store']
    },
    {
        id: 'bullwhip_effect',
        number: 2,
        title: 'The Bullwhip Effect',
        icon: 'warning',
        description: 'A small change in customer demand can create massive swings upstream. A modest rise in shop sales can turn into a much larger swing in orders at the factory. This amplification is the Bullwhip Effect.',
        keyPoints: [
            'Demand signals get distorted as they travel upstream',
            'Batch ordering and promotions amplify variability',
            'Information sharing across the chain reduces the effect',
            'Over-reacting to short-term trends makes the swings worse'
        ],
        realWorldExample: {
            electronics: 'A parts shortage leads buyers to place orders with several suppliers at once. Factories read this as real demand and add output; when the shortage eases, duplicate orders are cancelled and it turns into surplus.',
            fmcg: 'Procter & Gamble logistics executives looking at orders for Pampers saw them swing more as they moved up the supply chain, away from sales in shops, and called this the "bullwhip" effect.',
            pharma: 'A severe flu season is predicted, so hospitals and distributors each order extra. If the season turns out mild, the stacked buffers become surplus stock that can expire.'
        },
        // Entries with a source are real events; all others are shown as illustrative examples
        realWorldSource: {
            fmcg: { label: 'Lee, Padmanabhan and Whang, MIT Sloan Management Review, 1997', url: 'https://sloanreview.mit.edu/article/the-bullwhip-effect-in-supply-chains' }
        },
        turnsRange: [5, 8],
        activeNodes: ['supplier', 'factory', 'warehouse']
    },
    {
        id: 'jit_safety_stock',
        number: 3,
        title: 'JIT & Safety Stock',
        icon: 'clock',
        description: 'Just-In-Time means ordering only what you need, when you need it — minimizing waste but maximizing risk. Safety stock is the buffer that catches you when things go wrong.',
        keyPoints: [
            'JIT reduces holding costs and waste dramatically',
            'JIT requires reliable suppliers and short lead times',
            'Safety stock protects against demand and supply variability',
            'The optimal strategy blends both approaches based on risk'
        ],
        realWorldExample: {
            electronics: 'A phone maker holds very few finished units but commits to key components months ahead. The buffer has moved from the warehouse into supplier capacity and contracts.',
            fmcg: 'A fashion retailer makes small batches and rarely reorders. It carries less unsold stock, but a style that sells out early is revenue it cannot recover.',
            pharma: 'A drug maker keeps months of safety stock of a critical ingredient, although lean practice would trim it, because running out affects patients.'
        },
        turnsRange: [9, 12],
        activeNodes: ['factory', 'warehouse', 'truck']
    },
    {
        id: 'risk_management',
        number: 4,
        title: 'Risk Management & Supply Disruption',
        icon: 'shield',
        description: 'Supply chains are only as strong as their weakest link. Ports close, suppliers go bankrupt, and natural disasters strike. The question isn\'t if disruption will happen — it\'s when.',
        keyPoints: [
            'Single-source dependencies create catastrophic risk',
            'Dual-sourcing costs more but provides resilience',
            'Geographic diversification protects against regional disruptions',
            'Contingency plans must be made before crises hit'
        ],
        realWorldExample: {
            electronics: 'In 2021 a major power outage disrupted production at Samsung’s chip plant in Austin, Texas. Samsung cited it in its first-quarter results as a reason semiconductor earnings fell, and said the line was back to normal in the second quarter.',
            fmcg: 'In March 2021 the container ship Ever Given ran aground and blocked the Suez Canal for six days. Cargo that depended on that route had to wait or take the longer way round Africa.',
            pharma: 'In 2017, after Hurricane Maria, reduced output at Baxter’s Puerto Rico facility worsened some existing US drug shortages. The FDA arranged temporary imports of an intravenous solution product and an antibiotic from Baxter sites abroad.'
        },
        // Entries with a source are real events; all others are shown as illustrative examples
        realWorldSource: {
            electronics: { label: 'Samsung Electronics, first-quarter 2021 results', url: 'https://news.samsung.com/global/samsung-electronics-announces-first-quarter-2021-results' },
            fmcg: { label: 'University of Gothenburg, on the cost of the Suez Canal blockage', url: 'https://gu.se/en/news/the-cost-of-the-suez-canal-blockage' },
            pharma: { label: 'US Food and Drug Administration, testimony to Congress, 24 October 2017', url: 'https://www.fda.gov/news-events/congressional-testimony/examining-hhs-public-health-preparedness-and-response-2017-hurricane-season-10242017' }
        },
        turnsRange: [13, 16],
        activeNodes: ['supplier', 'ship']
    },
    {
        id: 'total_cost_strategy',
        number: 5,
        title: 'Total Cost of Ownership & Strategy',
        icon: 'coins',
        description: 'The cheapest supplier isn\'t always the cheapest option. Total Cost of Ownership accounts for quality, lead time, risk, sustainability, and hidden costs that compound over time.',
        keyPoints: [
            'Purchase price is only one part of total cost',
            'Hidden costs include quality failures, delays, and compliance',
            'Sustainable sourcing reduces long-term regulatory risk',
            'Strategic decisions require balancing multiple competing objectives'
        ],
        realWorldExample: {
            electronics: 'A cheaper battery cell saves a little on every unit. If it fails in use, returns, replacements and investigation all count against that saving.',
            fmcg: 'A retailer looks past unit price to a supplier’s packaging, pallet loading and transport, because waste in any of them ends up in the total cost.',
            pharma: 'In 2013 Ranbaxy’s US subsidiary pleaded guilty to felony charges over adulterated drugs made at two of the company’s plants in India, and Ranbaxy agreed to pay $500 million. A unit price says nothing about that kind of cost.'
        },
        // Entries with a source are real events; all others are shown as illustrative examples
        realWorldSource: {
            pharma: { label: 'US HHS Office of Inspector General, May 2013', url: 'https://oig.hhs.gov/fraud/enforcement/generic-drug-manufacturer-ranbaxy-pleads-guilty-and-agrees-to-pay-500-million-to-resolve-false-claims-allegations-cgmp-violations-and-false-statements-to-the-fda' }
        },
        turnsRange: [17, 20],
        activeNodes: ['supplier', 'factory', 'warehouse', 'truck', 'store']
    },
    {
        id: 'logistics_transportation',
        number: 6,
        title: 'Logistics & Transportation',
        icon: 'truck',
        description: 'Getting products from A to B sounds simple — until you factor in multi-modal transport, last-mile delivery costs, and route optimization across continents.',
        keyPoints: [
            'Multi-modal transport balances speed, cost, and reliability',
            'Last-mile delivery is often the most expensive leg of the journey',
            'Better routing can cut distance, cost and delay',
            'Warehouse placement determines your entire delivery network efficiency'
        ],
        realWorldExample: {
            electronics: 'An online electronics seller adds lockers and local hubs to deliver faster. Each step closer to the customer adds sites to stock and run.',
            fmcg: 'A drinks maker uses large trucks between cities and smaller vehicles where roads are poor. The right transport mode depends on the route, not only on price per kilometre.',
            pharma: 'In August 2020 the US government said McKesson would be a central distributor of future COVID-19 vaccines, under an option in an existing CDC contract. For products like these, temperature control is part of the network design.'
        },
        // Entries with a source are real events; all others are shown as illustrative examples
        realWorldSource: {
            pharma: { label: 'American Hospital Association news, 17 August 2020', url: 'https://www.aha.org/news/headline/2020-08-17-hhs-awards-mckesson-contract-distribute-covid-19-vaccine' }
        },
        turnsRange: [21, 24],
        activeNodes: ['warehouse', 'truck', 'store']
    },
    {
        id: 'quality_management',
        number: 7,
        title: 'Quality Management',
        icon: 'checkmark',
        description: 'Quality isn\'t just inspection at the end of the line — it\'s a philosophy that permeates every process. Six Sigma, defect rates, and the staggering cost of poor quality can make or break a brand.',
        keyPoints: [
            'Six Sigma aims for 3.4 defects per million opportunities',
            'The cost of poor quality includes returns, warranty, and brand damage',
            'Preventing a defect is usually cheaper than finding it later or letting it reach a customer',
            'Quality management requires supplier partnerships, not just audits'
        ],
        realWorldExample: {
            electronics: 'Samsung recalled the Galaxy Note7 in 2016 after battery incidents. In January 2017 it said its own investigation and three independent ones had concluded that the batteries were the cause.',
            fmcg: 'In 2008 melamine-contaminated infant formula and milk products in China were linked to about 294,000 cases of illness and six deaths (Health Ministry figures to 1 December 2008).',
            pharma: 'In 1982 seven people in Chicago died after taking Tylenol capsules that had been laced with cyanide. That year the FDA issued tamper-resistant packaging requirements.'
        },
        // Entries with a source are real events; all others are shown as illustrative examples
        realWorldSource: {
            electronics: { label: 'Samsung Newsroom, 23 January 2017', url: 'https://news.samsung.com/global/samsung-electronics-announces-cause-of-galaxy-note7-incidents-in-press-conference' },
            fmcg: { label: 'Environmental Health Perspectives, 2009, by World Health Organization authors', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2799451/' },
            pharma: { label: 'US Food and Drug Administration, history of drug regulation', url: 'https://www.fda.gov/about-fda/histories-product-regulation/promoting-safe-effective-drugs-100-years' }
        },
        turnsRange: [25, 28],
        activeNodes: ['supplier', 'factory', 'warehouse']
    },
    {
        id: 'sustainability_circular',
        number: 8,
        title: 'Sustainability & Circular Economy',
        icon: 'leaf',
        description: 'The linear "take-make-dispose" model is dying. Forward-thinking supply chains are closing the loop — reducing carbon footprints, enabling reverse logistics, and building ethical sourcing into their DNA.',
        keyPoints: [
            'Some markets require some companies to report their carbon footprint',
            'Reverse logistics turns end-of-life products into new revenue streams',
            'Ethical sourcing protects against regulatory and reputational risk',
            'Circular design can lower material costs where parts or materials are recovered'
        ],
        realWorldExample: {
            electronics: 'A phone designed with replaceable parts and a take-back scheme can be repaired and its materials recovered, at the price of design effort and collection logistics.',
            fmcg: 'A clothing brand takes back used garments, repairs them and resells them. It earns a second sale and has to run a return flow to do it.',
            pharma: 'A drug maker redesigns packaging to use less plastic. The saving has to be weighed against product protection and regulatory requirements.'
        },
        turnsRange: [29, 32],
        activeNodes: ['supplier', 'factory', 'warehouse', 'truck', 'store']
    }
];

export function getChapterForTurn(turn) {
    return CHAPTERS.find(ch => turn >= ch.turnsRange[0] && turn <= ch.turnsRange[1]) || null;
}

export function getChapterIndex(turn) {
    return CHAPTERS.findIndex(ch => turn >= ch.turnsRange[0] && turn <= ch.turnsRange[1]);
}

export function isFirstTurnOfChapter(turn) {
    return CHAPTERS.some(ch => ch.turnsRange[0] === turn);
}

export function isLastTurnOfChapter(turn) {
    return CHAPTERS.some(ch => ch.turnsRange[1] === turn);
}
