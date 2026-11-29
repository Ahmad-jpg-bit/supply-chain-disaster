/**
 * Board-meeting recall questions — one per chapter concept.
 *
 * Shown at the start of a chapter, asking about a concept from an EARLIER
 * chapter (spaced retrieval). Keyed by chapter id; each maps 1:1 to the
 * CSCP definition taught by that chapter's DefinitionCard.
 *
 * Shape: { concept, asker, question, options[3], correctIndex, explanation }
 */

export const RECALL_QUESTIONS = {

    demand_forecasting: {
        concept: 'MAPE',
        asker: 'CFO',
        question: 'Our forecast ran a 20% MAPE last year. What does that actually mean for operations?',
        options: [
            'On average, our forecasts missed actual demand by about 20% (as a percentage of actual demand), over or under',
            'We lost 20% of revenue to forecasting software costs',
            'Demand grew 20% faster than we projected each quarter',
        ],
        correctIndex: 0,
        explanation: 'MAPE is the average size of a forecast error as a percentage of actual demand. If demand is 100 and you forecast 120, that period’s error is 20% — it does not mean one unit in five was wrong. Whether you run short depends on stock and deliveries.',
    },

    bullwhip_effect: {
        concept: 'Bullwhip Effect',
        asker: 'VP of Manufacturing',
        question: 'In this hypothetical, retail demand moved only 5%, but our factory orders swung 40%. What is going on?',
        options: [
            'Our factory is simply overproducing to hit utilisation targets',
            'The bullwhip effect — small demand changes amplify upstream as each tier adds its own buffer',
            'Seasonal demand — the swing will cancel out next quarter',
        ],
        correctIndex: 1,
        explanation: 'That amplification is the bullwhip effect. Its causes include forecasting from orders instead of end demand, order batching, shortage gaming and price swings, and each needs its own remedy; for the first, share end-customer sales data upstream. (The 5% and 40% here are invented for the question.)',
    },

    jit_safety_stock: {
        concept: 'Reorder Point & Safety Stock',
        asker: 'Head of Inventory',
        question: 'Daily demand averages 100 units and lead time is 10 days. With 50 units of safety stock, where is our reorder point?',
        options: [
            '1,000 units — safety stock is separate from the reorder point',
            '150 units — daily demand plus safety stock',
            '1,050 units — (average demand × lead time) + safety stock',
        ],
        correctIndex: 2,
        explanation: 'Reorder point = expected demand during the lead time + safety stock = (100 × 10) + 50 = 1,050. Order when inventory position (on hand + on order − backorders) reaches it; if demand and lead time run as expected, the order arrives about as stock falls to the buffer.',
    },

    risk_management: {
        concept: 'Supply Chain Risk Management',
        asker: 'Board Chair',
        question: 'Our sole supplier just filed for bankruptcy. Which SCRM practice would have limited this exposure?',
        options: [
            'Dual sourcing — qualifying a second supplier before the failure, trading some cost for resilience',
            'Negotiating a lower unit price in the original contract',
            'Carrying zero inventory so nothing is stranded with the supplier',
        ],
        correctIndex: 0,
        explanation: 'A single source concentrates risk. Qualifying a second supplier costs something in ordinary times and can reduce the chance, or the impact, of one failure stopping your line.',
    },

    total_cost_strategy: {
        concept: 'Total Cost of Ownership',
        asker: 'CFO',
        question: 'Supplier B quotes 20% below Supplier A. Under TCO thinking, when is B still the wrong choice?',
        options: [
            'Never — the lowest unit price is by definition the lowest cost',
            'When B\'s defects, longer lead times, and inspection needs cost more than the 20% saved',
            'Only if B is in a different country than A',
        ],
        correctIndex: 1,
        explanation: 'TCO counts everything after the invoice: quality failures, expedited freight, inspection, carrying cost of longer lead times. A cheaper unit price can end up carrying a higher total cost once those are added.',
    },

    logistics_transportation: {
        concept: 'Intermodal Transportation',
        asker: 'Logistics Director',
        question: 'Why would we route freight sea-then-rail instead of trucking the whole lane?',
        options: [
            'Intermodal combines modes in one container and can lower cost on some lanes, usually with extra handling or time',
            'Trucks cannot legally carry containerised freight across borders',
            'It is always faster than road on every lane',
        ],
        correctIndex: 0,
        explanation: 'Intermodal moves one container across ship, rail and truck legs. Whether it saves money, and how much time it adds, depends on the route, the shipment and the service, so compare the actual options.',
    },

    quality_management: {
        concept: 'Cost of Quality',
        asker: 'VP of Customer Experience',
        question: 'Defective units reached customers last quarter. In Cost of Quality terms, what did we just incur?',
        options: [
            'Prevention costs — money spent stopping defects before they occur',
            'Appraisal costs — money spent inspecting and testing product',
            'External failure costs — defects that reached customers: returns, replacements and lost trust',
        ],
        correctIndex: 2,
        explanation: 'Cost of Quality splits into prevention, appraisal, internal failure and external failure. Defects that reach customers are external failure: returns, warranty claims and replacements. Inspection costs money now; a defect caught before shipment may avoid some of those costs.',
    },

    sustainability_circular: {
        concept: 'Reverse Logistics',
        asker: 'Sustainability Officer',
        question: 'What distinguishes a circular supply chain from a traditional linear one?',
        options: [
            'It runs entirely on renewable energy',
            'Products flow back — returns, refurbishment, and recycling feed materials into new production instead of landfill',
            'It uses circular shipping routes to cut fuel burn',
        ],
        correctIndex: 1,
        explanation: 'Linear is take-make-dispose. Circular uses reverse logistics to recover, repair or recycle products and materials, which can reduce waste and raw material use when the recovery is worth its cost.',
    },

    global_crisis_management: {
        concept: 'Business Continuity Planning',
        asker: 'Board Chair',
        question: 'A canal blockage just froze our primary trade lane. What separates firms with real BCP from the rest?',
        options: [
            'They pre-identified alternate routes, suppliers, and decision triggers — the plan existed before the crisis',
            'They carry enough cash to wait out any disruption indefinitely',
            'They avoid international shipping altogether',
        ],
        correctIndex: 0,
        explanation: 'Business Continuity Planning is done before the disruption: mapped alternate lanes, pre-qualified backup suppliers, and thresholds that trigger the switch. In a crisis you execute a plan — you don\'t write one.',
    },

    multi_regional_networks: {
        concept: 'Nearshoring & Network Design',
        asker: 'Strategy Director',
        question: 'We are weighing moving production from Asia to Mexico. What is the core nearshoring trade-off?',
        options: [
            'Compare delivered cost, lead time and risk: moving closer can raise or lower each of them',
            'Lower unit cost with no operational differences',
            'It only matters for tax purposes',
        ],
        correctIndex: 0,
        explanation: 'Nearshoring can change unit cost, freight, duty, lead time and risk in either direction. Network design compares the total for the actual options, not the unit price alone.',
    },
};
