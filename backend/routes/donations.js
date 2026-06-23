import express from 'express';
import { pool } from '../db.js';
import { auth } from '../models/authMiddleware.js';
const router = express.Router();

/**
 * @route POST /api/donations
 * @desc Record a new donation in the database
 * @access Private (Donor)
 */
router.post('/', auth(), async (req, res) => {
    const { campaign_id, amount_wei, transaction_hash } = req.body;
    const donor_user_id = req.user.id;

    // Validate required fields
    if (!campaign_id || !amount_wei || !transaction_hash) {
        return res.status(400).json({
            error: 'Missing required donation details',
            required: ['campaign_id', 'amount_wei', 'transaction_hash']
        });
    }

    // Validate transaction hash format
    if (!transaction_hash.match(/^0x[a-fA-F0-9]{64}$/)) {
        return res.status(400).json({ error: 'Invalid transaction hash format' });
    }

    try {
        // Validate amount_wei is a valid number
        let amountWei;
        try {
            amountWei = BigInt(amount_wei);
        } catch (e) {
            return res.status(400).json({ error: 'Invalid donation amount format' });
        }

        if (amountWei <= 0) {
            return res.status(400).json({ error: 'Donation amount must be greater than 0' });
        }

        // Check if campaign exists and is active
        const [campaignCheck] = await pool.execute(
            'SELECT id, active FROM campaigns WHERE id = ?',
            [campaign_id]
        );
        if (campaignCheck.length === 0) {
            return res.status(404).json({ error: 'Campaign not found' });
        }

        if (!campaignCheck[0].active) {
            return res.status(400).json({ error: 'Campaign is no longer active' });
        }

        // Check for duplicate transaction
        const [duplicateCheck] = await pool.execute(
            'SELECT id, status FROM donations WHERE transaction_hash = ?',
            [transaction_hash]
        );
        if (duplicateCheck.length > 0) {
            const existingDonation = duplicateCheck[0];
            return res.status(409).json({
                error: 'Transaction already recorded',
                donation_id: existingDonation.id,
                status: existingDonation.status
            });
        }

        // Insert donation with better error handling
        const [result] = await pool.execute(
            `INSERT INTO donations (campaign_id, donor_user_id, donor_eth_address, amount_wei, transaction_hash, status, created_at)
             VALUES (?, ?, ?, ?, ?, 'success', NOW())`,
            [campaign_id, donor_user_id, req.user.eth_address, amount_wei, transaction_hash]
        );

        if (result.affectedRows > 0) {
            res.status(201).json({
                message: 'Donation recorded successfully!',
                donation_id: result.insertId,
                status: 'success',
                transaction_hash: transaction_hash
            });
        } else {
            console.error('No rows affected when inserting donation');
            res.status(500).json({ error: 'Failed to record donation - no database changes made' });
        }
    } catch (error) {
        console.error('Error recording donation:', error);

        // Handle specific database errors
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ error: 'Duplicate transaction detected' });
        }

        if (error.code === 'ER_NO_REFERENCED_ROW_2') {
            return res.status(400).json({ error: 'Invalid campaign reference' });
        }

        res.status(500).json({
            error: 'Database error occurred',
            details: process.env.NODE_ENV === 'development' ? error.message : 'Please try again later'
        });
    }
});

/**
 * @route POST /api/donations/record
 * @desc Record donation from web3 transaction (used by frontend)
 * @access Public (with transaction verification)
 */
router.post('/record', async (req, res) => {
    const { campaign_id, donor_user_id, donor_eth_address, transaction_hash, amount_wei, public_name } = req.body;

    // Validate required fields
    if (!campaign_id || !donor_eth_address || !transaction_hash || !amount_wei) {
        return res.status(400).json({
            error: 'Missing required fields',
            required: ['campaign_id', 'donor_eth_address', 'transaction_hash', 'amount_wei']
        });
    }

    // Validate Ethereum address format
    if (!donor_eth_address.match(/^0x[a-fA-F0-9]{40}$/)) {
        return res.status(400).json({ error: 'Invalid Ethereum address format' });
    }

    // Validate transaction hash format
    if (!transaction_hash.match(/^0x[a-fA-F0-9]{64}$/)) {
        return res.status(400).json({ error: 'Invalid transaction hash format' });
    }

    try {
        // Validate amount_wei is a valid number
        let amountWei;
        try {
            amountWei = BigInt(amount_wei);
        } catch (e) {
            return res.status(400).json({ error: 'Invalid donation amount format' });
        }

        if (amountWei <= 0) {
            return res.status(400).json({ error: 'Donation amount must be greater than 0' });
        }

        // Check if campaign exists and is active
        const [campaignCheck] = await pool.execute(
            'SELECT id, active FROM campaigns WHERE id = ?',
            [campaign_id]
        );
        if (campaignCheck.length === 0) {
            return res.status(404).json({ error: 'Campaign not found' });
        }

        if (!campaignCheck[0].active) {
            return res.status(400).json({ error: 'Campaign is no longer active' });
        }

        // Check for duplicate transaction
        const [duplicateCheck] = await pool.execute(
            'SELECT id, status FROM donations WHERE transaction_hash = ?',
            [transaction_hash]
        );
        if (duplicateCheck.length > 0) {
            const existingDonation = duplicateCheck[0];
            return res.status(409).json({
                error: 'Transaction already recorded',
                donation_id: existingDonation.id,
                status: existingDonation.status
            });
        }

        // Insert donation with better error handling
        const [result] = await pool.execute(
            `INSERT INTO donations (campaign_id, donor_user_id, donor_eth_address, amount_wei, transaction_hash, status, created_at)
             VALUES (?, ?, ?, ?, ?, 'success', NOW())`,
            [campaign_id, donor_user_id || null, donor_eth_address, amount_wei.toString(), transaction_hash]
        );

        if (result.affectedRows > 0) {
            res.status(201).json({
                message: 'Donation recorded successfully!',
                donation_id: result.insertId,
                status: 'success',
                transaction_hash: transaction_hash
            });
        } else {
            console.error('No rows affected when inserting donation');
            res.status(500).json({ error: 'Failed to record donation - no database changes made' });
        }
    } catch (error) {
        console.error('Error recording donation:', error);

        // Handle specific database errors
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ error: 'Duplicate transaction detected' });
        }

        if (error.code === 'ER_NO_REFERENCED_ROW_2') {
            return res.status(400).json({ error: 'Invalid campaign reference' });
        }

        res.status(500).json({
            error: 'Database error occurred',
            details: process.env.NODE_ENV === 'development' ? error.message : 'Please try again later'
        });
    }
});

/**
 * @route GET /api/donations/me
 * @desc Get donation history for the authenticated donor
 * @access Private (Donor)
 */
router.get('/me', auth(), async (req, res) => {
    const donor_user_id = req.user.id;
    try {
        const [rows] = await pool.execute(
            `SELECT d.*, c.title as campaign_title, c.image_url as campaign_image
             FROM donations d
             JOIN campaigns c ON d.campaign_id = c.id
             WHERE d.donor_user_id = ?
             ORDER BY d.created_at DESC`,
            [donor_user_id]
        );

        const [summary] = await pool.execute(
            `SELECT 
                COUNT(*) as total_donations,
                SUM(amount_wei) as total_donated_wei
             FROM donations 
             WHERE donor_user_id = ? AND status = 'success'`,
            [donor_user_id]
        );

        res.status(200).json({
            donations: rows,
            summary: {
                total_donations: parseInt(summary[0].total_donations || 0),
                total_donated_wei: summary[0].total_donated_wei || '0'
            }
        });
    } catch (error) {
        console.error('Error fetching donation history:', error);
        res.status(500).json({ error: 'Database error', details: error.message });
    }
});

/**
 * @route GET /api/donations/history
 * @desc Get donation history for the authenticated donor (alias for /me)
 * @access Private (Donor)
 */
router.get('/history', auth(), async (req, res) => {
    const donor_user_id = req.user.id;
    try {
        const [rows] = await pool.execute(
            `SELECT d.*, c.title as campaign_title, c.image_url as campaign_image
             FROM donations d
             JOIN campaigns c ON d.campaign_id = c.id
             WHERE d.donor_user_id = ?
             ORDER BY d.created_at DESC`,
            [donor_user_id]
        );

        const [summary] = await pool.execute(
            `SELECT 
                COUNT(*) as total_donations,
                SUM(amount_wei) as total_donated_wei
             FROM donations 
             WHERE donor_user_id = ? AND status = 'success'`,
            [donor_user_id]
        );

        res.status(200).json({
            donations: rows,
            summary: {
                total_donations: parseInt(summary[0].total_donations || 0),
                total_donated_wei: summary[0].total_donated_wei || '0'
            }
        });
    } catch (error) {
        console.error('Error fetching donation history:', error);
        res.status(500).json({ error: 'Database error', details: error.message });
    }
});

/**
 * @route GET /api/donations/export/:campaign_id
 * @desc Export donations for a specific campaign as CSV
 * @access Private (Campaign Owner or Admin)
 */
router.get('/export/:campaign_id', auth(), async (req, res) => {
    const { campaign_id } = req.params;
    const user_id = req.user.id;

    try {
        // Check if user owns the campaign or is admin
        const [campaignCheck] = await pool.execute(
            `SELECT c.*, u.role 
             FROM campaigns c
             JOIN users u ON c.owner_user_id = u.id
             WHERE c.id = ?`,
            [campaign_id]
        );

        if (campaignCheck.length === 0) {
            return res.status(404).json({ error: 'Campaign not found' });
        }

        const campaign = campaignCheck[0];
        if (campaign.owner_user_id !== user_id && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Access denied' });
        }

        const [donations] = await pool.execute(
            `SELECT 
                d.id as donation_id,
                d.donor_eth_address as donor_address,
                u.name as donor_name,
                u.email as donor_email,
                d.amount_wei as amount_wei,
                (d.amount_wei / 1e18) as amount_eth,
                d.transaction_hash,
                d.created_at as donation_date,
                d.status
             FROM donations d
             LEFT JOIN users u ON d.donor_user_id = u.id
             WHERE d.campaign_id = ?
             ORDER BY d.created_at DESC`,
            [campaign_id]
        );

        // Convert to CSV
        const csvHeaders = ['Donation ID', 'Donor Address', 'Donor Name', 'Donor Email', 'Amount (Wei)', 'Amount (ETH)', 'Transaction Hash', 'Date', 'Status'];
        const csvRows = donations.map(d => [
            d.donation_id,
            d.donor_address,
            d.donor_name || 'Anonymous',
            d.donor_email || 'N/A',
            d.amount_wei,
            d.amount_eth,
            d.transaction_hash,
            d.donation_date,
            d.status
        ]);

        let csvContent = csvHeaders.join(',') + '\n';
        csvRows.forEach(row => {
            csvContent += row.map(field => `"${field}"`).join(',') + '\n';
        });

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="campaign_${campaign_id}_donations.csv"`);
        res.send(csvContent);

    } catch (error) {
        console.error('Error exporting donations:', error);
        res.status(500).json({ error: 'Database error', details: error.message });
    }
});

/**
 * @route GET /api/donations/all
 * @desc Get all donations (admin view)
 * @access Private (Admin)
 */
router.get('/all', auth('admin'), async (req, res) => {
    try {
        const [rows] = await pool.execute(
            `SELECT d.*, c.title as campaign_title, u.name as donor_name, u.email as donor_email
             FROM donations d
             JOIN campaigns c ON d.campaign_id = c.id
             LEFT JOIN users u ON d.donor_user_id = u.id
             ORDER BY d.created_at DESC`
        );
        res.status(200).json(rows);
    } catch (error) {
        console.error('Error fetching all donations:', error);
        res.status(500).json({ error: 'Database error', details: error.message });
    }
});

/**
 * @route GET /api/donations/campaign/:campaign_id/transactions
 * @desc Get all transactions for a specific campaign
 * @access Private (Campaign Owner)
 */
router.get('/campaign/:campaign_id/transactions', auth(), async (req, res) => {
    const { campaign_id } = req.params;
    const user_id = req.user.id;

    try {
        // Check if user owns the campaign
        const [campaignCheck] = await pool.execute(
            'SELECT id, title FROM campaigns WHERE id = ? AND owner_user_id = ?',
            [campaign_id, user_id]
        );

        if (campaignCheck.length === 0) {
            return res.status(403).json({ error: 'Access denied or campaign not found' });
        }

        // Get all transactions for this campaign
        const [transactions] = await pool.execute(
            `SELECT 
                d.id as transaction_id,
                d.donor_eth_address as user_address,
                u.name as user_name,
                u.email as user_email,
                d.amount_wei,
                (d.amount_wei / 1e18) as amount_eth,
                d.transaction_hash,
                d.created_at as transaction_date,
                d.status
             FROM donations d
             LEFT JOIN users u ON d.donor_user_id = u.id
             WHERE d.campaign_id = ?
             ORDER BY d.created_at DESC`,
            [campaign_id]
        );

        // Get campaign summary
        const [summary] = await pool.execute(
            `SELECT 
                COUNT(*) as total_transactions,
                SUM(amount_wei) as total_amount_wei,
                AVG(amount_wei) as avg_amount_wei
             FROM donations 
             WHERE campaign_id = ? AND status = 'success'`,
            [campaign_id]
        );

        res.status(200).json({
            campaign: campaignCheck[0],
            transactions: transactions,
            summary: {
                total_transactions: parseInt(summary[0].total_transactions || 0),
                total_amount_wei: summary[0].total_amount_wei || '0',
                avg_amount_wei: summary[0].avg_amount_wei || '0'
            }
        });
    } catch (error) {
        console.error('Error fetching campaign transactions:', error);
        res.status(500).json({ error: 'Database error', details: error.message });
    }
});

export default router;
