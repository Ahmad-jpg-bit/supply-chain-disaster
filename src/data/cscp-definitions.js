/**
 * Chapter concept cards — one key term per chapter, mapped by chapter ID. These are supply chain concepts that are also
 * studied for certifications such as ASCM's CSCP, but the cards are NOT mapped to any exam content outline (the current
 * CSCP outline, version 5.0, has eight modules; the three "domains" the cards used to show belong to an older version).
 * `domain` is only the card's colour group; `topic` is what the player sees.
 */

export const CSCP_DEFINITIONS = {

    // Chapter 1 — Demand Forecasting & Inventory Basics
    demand_forecasting: {
        term:       'Mean Absolute Percentage Error (MAPE)',
        domain:     'SCPE',
        topic:      'Demand forecasting',
        definition:
            'MAPE (mean absolute percentage error) is the average size of a forecast error as a percentage of actual demand. For each period, take the absolute gap between forecast and actual demand, divide it by that period’s actual demand, then average. A lower MAPE means the forecasts were, on average, closer to what actually sold, and because it is a percentage it can be compared across products of different sizes. A period with zero actual demand has no percentage error, because it would mean dividing by zero; the game leaves such a quarter out of your forecast score.',
        whyItMatters:
            'If demand is 100 and you forecast 120, the absolute percentage error for that period is 20%. Whether you run short depends on stock and deliveries. MAPE gives the size of the typical miss, not how often you were wrong, and not whether you were biased high or low; MAD and bias measures show the rest.',
        examTip:
            'MAPE = (1 ÷ n) × Σ (|Actual − Forecast| ÷ Actual) × 100. Worked example: forecasts 900 and 1,100 against actual demand of 1,000 and 1,000 give gaps of 10% and 10%, so MAPE = 10%. Compare MAPE (percentage-based, good across products) with MAD, the mean absolute deviation in units, which is commonly used to estimate the variability that safety stock must cover.',
        memoryHook: 'MAPE is the typical size of your miss, as a percent of what actually sold. It says how far off you usually are, not how often.',
    },

    // Chapter 2 — The Bullwhip Effect
    bullwhip_effect: {
        term:       'Bullwhip Effect',
        domain:     'SCPE',
        topic:      'Demand variability',
        definition:
            'The bullwhip effect is the tendency of orders to swing more than end-customer demand as you move upstream through a supply chain. Procter & Gamble logistics executives used the name for what they saw in orders for Pampers. Lee, Padmanabhan and Whang published an analysis of its causes in 1997; Jay Forrester had studied demand amplification decades earlier.',
        whyItMatters:
            'Lee, Padmanabhan and Whang described four causes: demand forecast updating (forecasting from the orders you receive), order batching, rationing and shortage gaming, and price variation. Each calls for a different response, so first find which one is at work. In this game the ratio you see compares how much your orders vary with how much demand varies.',
        examTip:
            'Match the countermeasure to the cause. Forecast updating: share end-customer sales data with upstream partners. Order batching: make smaller, more frequent orders practical by lowering the cost of placing them. Shortage gaming: allocate scarce supply by past sales, not by order size. Price variation: cut back temporary discounts that invite forward buying. No single measure addresses all four.',
        memoryHook: 'A small flick of the wrist at the retail end becomes a violent crack at the factory end. The further upstream, the louder the crack.',
    },

    // Chapter 3 — JIT & Safety Stock
    jit_safety_stock: {
        term:       'Reorder Point (ROP) & Safety Stock',
        domain:     'SCPE',
        topic:      'Inventory planning',
        definition:
            'In continuous review, you reorder when inventory position reaches expected demand during the lead time plus safety stock. Inventory position is stock on hand plus stock on order, minus backorders. If you expect to use 100 units before the replenishment arrives and want a 20-unit buffer, your reorder point is 120. Safety stock is included in the reorder point, not held on top of it.',
        whyItMatters:
            'Set too low, a reorder point makes running out more likely; set too high, it ties up cash in stock. This game works differently from continuous review: you decide one order each quarter, lead time is counted in whole quarters, and your safety-stock figure is a level you aim to keep. Stock for a quarter has to be ordered at least a quarter ahead.',
        examTip:
            'If demand during the lead time is roughly normally distributed, Safety Stock = Z × σ_LTD, where Z is the z-score for the target cycle service level (the chance of not running out during one replenishment cycle) and σ_LTD is the standard deviation of demand during the lead time. A 95% cycle service level uses Z ≈ 1.65 and 99% uses Z ≈ 2.33. Worked example: demand averages 100 units a day, the lead time is a fixed 10 days and σ_LTD is 30 units, so ROP = 100 × 10 + 1.65 × 30 ≈ 1,050 units.',
        memoryHook: 'ROP is your "order now" alarm. Safety stock is the cushion built into that alarm for demand or delivery that turns out worse than expected.',
    },

    // Chapter 4 — Risk Management & Supply Disruption
    risk_management: {
        term:       'Supply Chain Risk Management (SCRM)',
        domain:     'SCD',
        topic:      'Supply risk',
        definition:
            'SCRM is the systematic identification, assessment, and mitigation of risks that could disrupt supply chain operations. It encompasses supply risk, demand risk, operational risk, and security risk. Key strategies include dual sourcing, geographic diversification, buffer stock, and business continuity planning (BCP).',
        whyItMatters:
            'Risk mitigation may reduce the likelihood of a disruption or its impact. A common framework runs identify → assess → mitigate → monitor, and the useful skill is matching the response to the risk: which exposure it is, how likely and how costly, and what the response itself costs.',
        examTip:
            'Mitigation acts before the event; contingency planning decides what to do if it happens. Hypothetical comparison: a second supplier costs $20,000 a year. A stoppage would cost $200,000, and you judge it 15% likely in a year without that supplier and 5% with it. Expected loss falls by $20,000 (10% of $200,000), so on expected cost alone you break even; how much a single bad year would hurt decides it.',
        memoryHook: 'SCRM is like insurance: you pay something in ordinary times to lose less when a disruption comes.',
    },

    // Chapter 5 — Total Cost of Ownership & Strategy
    total_cost_strategy: {
        term:       'Total Cost of Ownership (TCO)',
        domain:     'SCD',
        topic:      'Sourcing and cost',
        definition:
            'TCO is the complete cost of procuring, operating, and retiring an asset or supplier relationship over its full lifecycle. It includes purchase price, transportation, quality failures, inventory holding, warranty, compliance, and end-of-life disposal — often revealing that the cheapest unit price is not the lowest total cost.',
        whyItMatters:
            'TCO is a widely used sourcing framework. It shows why a supplier with a higher unit price can sometimes cost less overall: freight, inspection, defects, inventory and end-of-life costs all belong in the comparison. Work it through for the case in front of you; sometimes the cheaper unit price is also the lower total.',
        examTip:
            'A typical TCO exercise compares two suppliers with different unit prices, lead times and defect rates. Calculate total annual cost including shipping, quality costs and holding costs, not just the per-unit price.',
        memoryHook: 'TCO = "true cost of ownership." The sticker price is the tip of the iceberg. Samsung’s Galaxy Note7 recall in 2016 is a reminder that costs can keep arriving after the sale.',
    },

    // Chapter 6 — Logistics & Transportation
    logistics_transportation: {
        term:       'Intermodal Transportation',
        domain:     'SCPE',
        topic:      'Logistics',
        definition:
            'Intermodal transportation is the use of two or more transport modes (for example ship, rail and truck) in one journey, with the goods staying in the same standard container. It can lower cost or emissions on some routes by giving each leg to a suitable mode. Standard (ISO) containers make the transfers between modes practical.',
        whyItMatters:
            'Freight prices and transit times depend on the route, the shipment and the service. Compare the options for the lane in front of you: price, days in transit, reliability and the handling between modes.',
        examTip:
            'Hypothetical comparison: trucking a load costs $3,000 and takes 4 days; rail with truck at both ends costs $2,300 and takes 7 days. Rail saves $700 and adds 3 days. If the extra stock and risk of those 3 days cost you less than $700, rail is the better choice for this load.',
        memoryHook: 'One container, several modes: the box moves between ship, train and truck without being unpacked.',
    },

    // Chapter 7 — Quality Management
    quality_management: {
        term:       'Cost of Quality (COQ)',
        domain:     'SCIBP',
        topic:      'Quality',
        definition:
            'Cost of Quality is the total cost of achieving product quality and of failing to. It has four components: Prevention Costs (training, process design), Appraisal Costs (inspection, testing), Internal Failure Costs (scrap, rework before delivery) and External Failure Costs (returns, recalls, warranty, lost customers).',
        whyItMatters:
            'Inspection costs money now. A defect caught before shipment may avoid rework at the customer or a return. A useful skill is putting each quality cost in the right category and comparing what a measure costs with the failures it is likely to avoid.',
        examTip:
            'A memory aid: PAIF — Prevention, Appraisal, Internal failure, External failure. Scrapping a faulty part on your own line is internal failure; handling the same part after a customer returns it is external failure. How much prevention or inspection is worth buying depends on the product and the risk.',
        memoryHook: 'Think of two kinds of quality spending: what you choose to spend to prevent and find defects, and what defects cost you when they get through.',
    },

    // Chapter 8 — Sustainability & Circular Economy
    sustainability_circular: {
        term:       'Reverse Logistics & Circular Economy',
        domain:     'SCIBP',
        topic:      'Sustainability and returns',
        definition:
            'Reverse logistics is the movement of goods from the customer back through the supply chain for return, repair, remanufacturing, recycling or disposal. A circular economy approach designs products so that they or their materials can be recovered and used again, to cut waste.',
        whyItMatters:
            'Reverse logistics matters more as sustainability becomes a business priority. Extended Producer Responsibility (EPR) rules in the EU, the UK and several US states make producers responsible for collecting or financing the recovery of certain products, such as packaging, electronics and batteries. Brands that design for recovery can reduce raw material exposure and regulatory risk.',
        examTip:
            'A repair may preserve a product’s function. Recycling can recover some of its materials. Compare recoverable value, processing cost and demand for the recovered output. Also distinguish returns management (handling what customers send back) from repair, remanufacturing and recycling.',
        memoryHook: 'Linear: take, make, dispose. Circular: take, make, recover, use again — where the recovery is worth doing.',
    },

    // Chapter 9 — Global Crisis Management (Expansion)
    global_crisis_management: {
        term:       'Business Continuity Planning (BCP)',
        domain:     'SCD',
        topic:      'Business continuity',
        definition:
            'Business Continuity Planning is the process of creating systems and procedures to ensure that critical supply chain functions can continue or rapidly recover during and after a major disruption. A BCP includes risk identification, impact analysis, recovery strategies, and regular simulation exercises (tabletop drills).',
        whyItMatters:
            'Continuity planning prepares for events such as site closures, system outages or blocked shipping lanes, and some regulated industries and customers expect a documented plan. It sits alongside SCRM, which identifies and reduces risks, and resilience design, which builds in the ability to recover.',
        examTip:
            'Recovery time objective (RTO) is how quickly a function must be restored. Recovery point objective (RPO) describes how far back in time your restored records may reach: a four-hour RPO allows for up to four hours of missing updates after an outage. RPO is about data. Physical stock lost in a fire or flood is a separate loss that needs its own plan. Maximum tolerable downtime (MTD) and work recovery time (WRT) are also used.',
        memoryHook: 'Run the fire drill before the fire: without a plan, you write one on the worst possible day.',
    },

    // Chapter 10 — Multi-Regional Logistics Networks (Expansion)
    multi_regional_networks: {
        term:       'Network Design & Nearshoring',
        domain:     'SCD',
        topic:      'Network design',
        definition:
            'Supply chain network design chooses the number, location and capacity of facilities (suppliers, factories, distribution centres, ports) to meet service requirements at an acceptable total cost. Nearshoring moves production or sourcing closer to the end market. It can change cost and lead time in either direction, depending on labour, freight, tariffs, suppliers and capacity.',
        whyItMatters:
            'Network decisions affect cost and service for years. Compare named options using unit cost, freight, duty, lead time and the stock each one requires.',
        examTip:
            'Hypothetical comparison: a distant source delivers at $40 a unit with an 8-week lead time; a nearer one at $44 with 2 weeks. On 10,000 units the nearer source costs $40,000 more and saves six weeks, so compare that premium with what six weeks of extra stock, delay and risk would cost. Another case could favour the nearer source on both cost and time. Adding facilities often raises fixed cost while shortening delivery to customers.',
        memoryHook: 'Compare delivered cost and lead time for the actual route; neither location wins by definition.',
    },
};
