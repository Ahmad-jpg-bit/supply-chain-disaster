/**
 * CSCP (Certified Supply Chain Professional) concept definitions.
 * One key term per chapter, mapped by chapter ID.
 *
 * Each entry aligns with the APICS CSCP exam domains:
 *   SCD  — Supply Chain Design
 *   SCPE — Supply Chain Planning & Execution
 *   SCIBP — Supply Chain Improvement & Best Practices
 */

export const CSCP_DEFINITIONS = {

    // Chapter 1 — Demand Forecasting & Inventory Basics
    demand_forecasting: {
        term:       'Mean Absolute Percentage Error (MAPE)',
        domain:     'SCPE',
        domainFull: 'Supply Chain Planning & Execution',
        definition:
            'MAPE (mean absolute percentage error) measures forecast accuracy as the average, across periods, of the absolute gap between forecast and actual demand, each gap expressed as a percentage of that period\'s actual demand. A lower MAPE means the forecasts were, on average, closer to what actually sold. Because it is a percentage it can be compared across products of different sizes, but it is undefined when actual demand is zero.',
        whyItMatters:
            'Every inventory and procurement decision is downstream of your forecast. A 20% MAPE means your forecasts missed actual demand by about 20% on average, in either direction. If you set stock exactly to the forecast, a miss on the high side leaves excess stock tying up cash and a miss on the low side risks a shortage. MAPE gives the size of the typical miss, not how often you were wrong, and not whether you were biased high or low; MAD and bias measures show the rest.',
        examTip:
            'MAPE = (1 ÷ n) × Σ (|Actual − Forecast| ÷ Actual) × 100. Worked example: forecasts 900 and 1,100 against actual demand of 1,000 and 1,000 give gaps of 10% and 10%, so MAPE = 10%. Compare MAPE (percentage-based, good across products) with MAD, the mean absolute deviation in units, which is commonly used to estimate the variability that safety stock must cover.',
        memoryHook: 'MAPE is the typical size of your miss, as a percent of what actually sold. It says how far off you usually are, not how often.',
    },

    // Chapter 2 — The Bullwhip Effect
    bullwhip_effect: {
        term:       'Bullwhip Effect',
        domain:     'SCPE',
        domainFull: 'Supply Chain Planning & Execution',
        definition:
            'The Bullwhip Effect is the phenomenon where small fluctuations in end-customer demand cause increasingly large swings in orders as they travel upstream through the supply chain. The name came from Procter & Gamble logistics executives who saw it in orders for Pampers; Jay Forrester had analysed demand amplification in supply chains decades earlier, and Lee, Padmanabhan and Whang (1997) set out its main causes.',
        whyItMatters:
            'Lee, Padmanabhan and Whang identified four main causes: demand signal processing (forecasting from the orders you receive), rationing and shortage gaming, order batching, and price fluctuations. Each has its own countermeasures, so knowing which cause is at work lets you diagnose real supply chain instability. In this game the ratio you see compares how much your orders vary with how much demand varies.',
        examTip:
            'A memory aid for the four causes: DROP — Demand signal processing, Rationing gaming, Order batching, Price fluctuations. Remedies include sharing demand information (for example vendor-managed inventory, EDI and collaborative planning such as CPFR), aligning order and pricing policies, and reducing order batching; no single fix addresses all four causes equally.',
        memoryHook: 'A small flick of the wrist at the retail end becomes a violent crack at the factory end. The further upstream, the louder the crack.',
    },

    // Chapter 3 — JIT & Safety Stock
    jit_safety_stock: {
        term:       'Reorder Point (ROP) & Safety Stock',
        domain:     'SCPE',
        domainFull: 'Supply Chain Planning & Execution',
        definition:
            'The Reorder Point is the inventory position (stock on hand plus stock on order, minus backorders) at which a new order is placed so that stock arrives before you run out. It has two parts: the expected demand during the lead time, plus safety stock, the buffer that covers demand or lead time turning out higher than expected. ROP = (Average demand per day × Lead time in days) + Safety Stock. Safety stock is included in the reorder point, not held on top of it.',
        whyItMatters:
            'ROP and safety stock calculations connect the JIT aim of minimal inventory with the reality that demand and lead times vary. Set too low, they mean stockouts; set too high, they mean cash tied up in stock that is not needed. In this game the lead time is counted in quarters, so stock for a quarter has to be ordered at least a quarter ahead.',
        examTip:
            'Safety Stock = Z × σ_LTD, where Z is the z-score for the target cycle service level (the chance of not stocking out during a replenishment cycle) and σ_LTD is the standard deviation of demand during the lead time. A 95% service level uses Z ≈ 1.65 and 99% uses Z ≈ 2.33. Worked example: demand averages 100 units a day, lead time is 10 days and σ_LTD is 30 units, so ROP = 100 × 10 + 1.65 × 30 ≈ 1,050 units (this assumes demand is independent from day to day and the lead time is fixed).',
        memoryHook: 'ROP is your "order now" alarm. Safety stock is the cushion built into that alarm for demand or delivery that turns out worse than expected.',
    },

    // Chapter 4 — Risk Management & Supply Disruption
    risk_management: {
        term:       'Supply Chain Risk Management (SCRM)',
        domain:     'SCD',
        domainFull: 'Supply Chain Design',
        definition:
            'SCRM is the systematic identification, assessment, and mitigation of risks that could disrupt supply chain operations. It encompasses supply risk, demand risk, operational risk, and security risk. Key strategies include dual sourcing, geographic diversification, buffer stock, and business continuity planning (BCP).',
        whyItMatters:
            'Disruptions since 2020 have made SCRM a priority for many companies. A common framework runs identify → assess → mitigate → monitor, and the useful skill is matching the response to the risk: which exposure is it, how likely and how costly, and what does the response itself cost.',
        examTip:
            'Risk frameworks often separate mitigation (acting before the event to reduce its likelihood or exposure, such as qualifying a second supplier) from contingency (planning how to respond or absorb impact if it happens, such as holding buffer stock). Some responses do both, so name which role a response plays before choosing one.',
        memoryHook: 'SCRM is like insurance — you pay a premium every day (dual sourcing, safety stock) so that when disaster hits, you don\'t go bankrupt.',
    },

    // Chapter 5 — Total Cost of Ownership & Strategy
    total_cost_strategy: {
        term:       'Total Cost of Ownership (TCO)',
        domain:     'SCD',
        domainFull: 'Supply Chain Design',
        definition:
            'TCO is the complete cost of procuring, operating, and retiring an asset or supplier relationship over its full lifecycle. It includes purchase price, transportation, quality failures, inventory holding, warranty, compliance, and end-of-life disposal — often revealing that the cheapest unit price is not the lowest total cost.',
        whyItMatters:
            'TCO is a widely used sourcing framework. It helps explain why companies sometimes pay a premium supplier price, why reshoring can make financial sense despite higher wages, and why quality failures often cost more than preventing them.',
        examTip:
            'A typical TCO exercise compares two suppliers with different unit prices, lead times and defect rates. Calculate total annual cost including shipping, quality costs and holding costs, not just the per-unit price.',
        memoryHook: 'TCO = "true cost of ownership." The sticker price is the tip of the iceberg. The 2016 Samsung Galaxy Note 7 recall, which cost Samsung billions of dollars, showed how large the costs after the sale can be.',
    },

    // Chapter 6 — Logistics & Transportation
    logistics_transportation: {
        term:       'Intermodal Transportation',
        domain:     'SCPE',
        domainFull: 'Supply Chain Planning & Execution',
        definition:
            'Intermodal transportation is the use of two or more different transport modes (e.g., ship + rail + truck) in a single, seamless journey using standardised containers. It can reduce cost, and sometimes carbon footprint, by assigning each leg to the mode that suits it best. The ISO container is the enabler that made global intermodal possible.',
        whyItMatters:
            'Modal selection is a trade-off: air (fast, expensive), ocean (slow, cheap), rail (medium cost, good for land corridors), and truck (flexible, suited to the last mile). An intermodal solution combines them and accepts extra handling and transfer time in return for lower cost.',
        examTip:
            'A typical ordering of cost per tonne-km, highest to lowest, is Air > Truck > Rail > Ocean > Pipeline (pipelines only suit liquids and gases). Speed is roughly the reverse, though not exactly. Time-sensitive, high-value goods point to air or expedited truck; bulk commodities point to ocean or rail.',
        memoryHook: 'One container, many modes. The humble 40-foot steel box is the reason global trade is possible — it fits on a ship, a train, and a truck without unpacking.',
    },

    // Chapter 7 — Quality Management
    quality_management: {
        term:       'Cost of Quality (COQ)',
        domain:     'SCIBP',
        domainFull: 'Supply Chain Improvement & Best Practices',
        definition:
            'Cost of Quality is the total cost incurred to achieve and maintain product quality. It has four components: Prevention Costs (training, process design), Appraisal Costs (inspection, testing), Internal Failure Costs (scrap, rework before delivery), and External Failure Costs (returns, recalls, warranty, lost customers). The goal is to invest in prevention to avoid the far greater costs of failure.',
        whyItMatters:
            'COQ shows that quality can be treated as an investment rather than only a cost. A well-known rule of thumb, the 1-10-100 rule, says fixing a problem costs roughly ten times more at the next stage and a hundred times more once it reaches the customer. It is a heuristic for the direction of the effect, not a measured ratio. A useful skill is classifying a given quality cost into the correct category.',
        examTip:
            'A memory aid: PAIF — Prevention, Appraisal, Internal failure, External failure. External failure is typically the most expensive and the one that can damage brand equity; internal failure is cheaper but still wasteful. Prevention is usually the best place to invest, though how much is worth spending depends on the product and the risk.',
        memoryHook: 'Think of COQ as a quality iceberg: appraisal and prevention are visible above water; internal and external failures are the massive hidden mass that sinks companies.',
    },

    // Chapter 8 — Sustainability & Circular Economy
    sustainability_circular: {
        term:       'Reverse Logistics & Circular Economy',
        domain:     'SCIBP',
        domainFull: 'Supply Chain Improvement & Best Practices',
        definition:
            'Reverse Logistics is the process of moving goods from end-consumer back through the supply chain for return, repair, remanufacturing, recycling, or disposal. The Circular Economy extends this into a design philosophy: products are designed from the outset to be recovered, refurbished, and re-entered into the supply chain — eliminating the concept of "waste."',
        whyItMatters:
            'Reverse logistics matters more as sustainability becomes a business priority. Extended Producer Responsibility (EPR) rules in the EU, the UK and several US states make producers responsible for collecting or financing the recovery of certain products, such as packaging, electronics and batteries. Brands that design for recovery can reduce raw material exposure and regulatory risk.',
        examTip:
            'Distinguish returns management (reactive: handling customer returns), repair and refurbishment (value recovery), and end-of-life recycling (material recovery). Options that keep the product intact, such as refurbishment or remanufacturing, generally recover more value than recycling it back to raw material, though the share depends on the product.',
        memoryHook: 'Linear economy: Take → Make → Dispose. Circular economy: Take → Make → Recover → Repeat. The future of supply chain runs in a loop, not a line.',
    },

    // Chapter 9 — Global Crisis Management (Expansion)
    global_crisis_management: {
        term:       'Business Continuity Planning (BCP)',
        domain:     'SCD',
        domainFull: 'Supply Chain Design',
        definition:
            'Business Continuity Planning is the process of creating systems and procedures to ensure that critical supply chain functions can continue or rapidly recover during and after a major disruption. A BCP includes risk identification, impact analysis, recovery strategies, and regular simulation exercises (tabletop drills).',
        whyItMatters:
            'After the pandemic and the Red Sea shipping disruptions, many boards treat continuity planning as a priority, and some regulated industries and customers expect documented continuity plans. It sits alongside SCRM (which identifies and reduces risks) and resilience design (which builds in the ability to recover).',
        examTip:
            'Continuity planning commonly uses four recovery metrics: RTO (Recovery Time Objective, how fast a function must be restored), RPO (Recovery Point Objective, how much recent data or activity you can afford to lose), MTD (Maximum Tolerable Downtime) and WRT (Work Recovery Time, the time to catch up once systems are back). They come from business continuity practice generally rather than from supply chain theory alone.',
        memoryHook: 'BCP is the fire drill you run before the fire. Companies without one discover their plan on the worst possible day.',
    },

    // Chapter 10 — Multi-Regional Logistics Networks (Expansion)
    multi_regional_networks: {
        term:       'Network Design & Nearshoring',
        domain:     'SCD',
        domainFull: 'Supply Chain Design',
        definition:
            'Supply Chain Network Design is the strategic process of determining the optimal number, location, and capacity of facilities (suppliers, factories, DCs, ports) to minimise total cost while meeting service level requirements. Nearshoring is a network design decision to relocate production or sourcing closer to the end market to reduce lead time, risk, and tariff exposure — at the cost of higher per-unit production cost.',
        whyItMatters:
            'Network design has a large and long-lasting effect on cost and service, and it brings together cost modelling, risk management and service-level targets. Nearshoring has drawn attention as geopolitics, pandemic disruptions and sustainability goals have changed how companies weigh cost against resilience.',
        examTip:
            'Network design problems typically trade off the number of facilities: more facilities mean higher fixed cost, lower transport cost and shorter lead times to customers; fewer facilities mean the reverse. The centre-of-gravity method is one simple way to reason about where to locate a facility.',
        memoryHook: 'Nearshoring trades unit cost for resilience and speed. Ask: "What is one day of lead time worth to my customer?" The answer usually justifies paying more per unit.',
    },
};
