const db = require('../database');

const calculateCashback = async (totalAmount, items) => {
    try {
        // Fetch active rules
        const [rules] = await db.query(
            "SELECT * FROM cashback_rules WHERE status = 'active' AND start_at <= NOW() AND (end_at IS NULL OR end_at >= NOW())"
        );

        let maxCashback = 0;
        let appliedRule = null;
        
        // Ensure totalAmount is a number
        const total = Number(totalAmount);

        for (const rule of rules) {
            // Check minimum order value
            if (total >= Number(rule.min_order_value)) {
                let current = 0;
                
                if (rule.type === 'percentage') {
                    current = (total * Number(rule.value)) / 100;
                } else if (rule.type === 'fixed') {
                    current = Number(rule.value);
                }
                
                if (current > maxCashback) {
                    maxCashback = current;
                    appliedRule = rule;
                }
            }
        }

        return { amount: Number(maxCashback.toFixed(2)), rule: appliedRule };
    } catch (error) {
        console.error('Error calculating cashback:', error);
        return { amount: 0, rule: null };
    }
};

module.exports = { calculateCashback };
