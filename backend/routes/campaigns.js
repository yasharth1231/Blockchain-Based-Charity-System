import express from 'express';
import { pool } from '../db.js';
import { auth } from '../models/authMiddleware.js';
const router = express.Router();

/**
 * @route GET /api/campaigns
 * @desc Get all active campaigns
 * @access Public
 */
router.get('/', async (req, res) => {
    try {
        const [rows] = await pool.execute(
            `SELECT c.*, u.name as owner_name, u.eth_address as owner_address
             FROM campaigns c
             JOIN users u ON c.owner_user_id = u.id
             WHERE c.active = 1
             ORDER BY c.created_at DESC`
        );
        res.status(200).json(rows);
    } catch (error) {
        console.error('Error fetching campaigns:', error);
        res.status(500).json({ error: 'Database error while fetching campaigns.' });
    }
});

/**
 * @route POST /api/campaigns
 * @desc Create a new campaign
 * @access Private (NPO/Charity)
 */
router.post('/', auth('npo'), async (req, res) => {
    const { title, description, category, goal_wei, image_url } = req.body;
    const owner_user_id = req.user.id;

    if (!title || !description || !goal_wei) {
        return res.status(400).json({ error: 'Missing required fields: title, description, goal_wei' });
    }

    try {
        // First, get the next contract_campaign_id
        const [maxResult] = await pool.execute(
            'SELECT MAX(contract_campaign_id) as max_id FROM campaigns'
        );
        const nextContractId = (maxResult[0].max_id || 0) + 1;

        const [result] = await pool.execute(
            `INSERT INTO campaigns (contract_campaign_id, owner_user_id, title, category, description, image_url, goal_wei, active, created_at) 
             VALUES (?, ?, ?, ?, ?, ?, ?, 1, NOW())`,
            [nextContractId, owner_user_id, title, category || 'General', description, image_url || null, goal_wei]
        );

        if (result.affectedRows > 0) {
            // Fetch the newly created campaign
            const [newCampaign] = await pool.execute(
                `SELECT c.*, u.name as owner_name 
                 FROM campaigns c 
                 JOIN users u ON c.owner_user_id = u.id 
                 WHERE c.id = ?`,
                [result.insertId]
            );
            res.status(201).json({
                message: 'Campaign created successfully!',
                campaign: newCampaign[0]
            });
        } else {
            res.status(500).json({ error: 'Failed to create campaign' });
        }
    } catch (error) {
        console.error('Error creating campaign:', error);
        res.status(500).json({ error: 'Database error while creating campaign.', details: error.message });
    }
});

/**
 * @route GET /api/campaigns/:id
 * @desc Get a specific campaign by ID
 * @access Public
 */
router.get('/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const [rows] = await pool.execute(
            `SELECT c.*, u.name as owner_name, u.eth_address as owner_address
             FROM campaigns c
             JOIN users u ON c.owner_user_id = u.id
             WHERE c.id = ?`,
            [id]
        );
        
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Campaign not found' });
        }
        
        res.status(200).json(rows[0]);
    } catch (error) {
        console.error('Error fetching campaign:', error);
        res.status(500).json({ error: 'Database error while fetching campaign.' });
    }
});

/**
 * @route GET /api/campaigns/:id/donations
 * @desc Get all donations for a specific campaign
 * @access Public
 */
router.get('/:id/donations', async (req, res) => {
    const { id } = req.params;
    try {
        const [rows] = await pool.execute(
            `SELECT d.*, u.name as donor_name, u.eth_address as donor_eth_address
             FROM donations d
             LEFT JOIN users u ON d.donor_user_id = u.id
             WHERE d.campaign_id = ?
             ORDER BY d.created_at DESC`,
            [id]
        );
        
        const [summary] = await pool.execute(
            `SELECT 
                COUNT(*) as total_donations,
                SUM(amount_wei) as total_raised_wei,
                COUNT(DISTINCT donor_eth_address) as unique_donors
             FROM donations 
             WHERE campaign_id = ? AND status = 'success'`,
            [id]
        );
        
        res.status(200).json({
            donations: rows,
            summary: summary[0]
        });
    } catch (error) {
        console.error('Error fetching campaign donations:', error);
        res.status(500).json({ error: 'Database error while fetching donations.' });
    }
});

/**
 * @route GET /api/campaigns/all-donations
 * @desc Get all donations across all campaigns (for admin/charity dashboard)
 * @access Private (Charity/Admin)
 */
router.get('/all-donations', auth('charity'), async (req, res) => {
    try {
        const [rows] = await pool.execute(
            `SELECT d.id, d.amount_wei, d.transaction_hash, d.status, d.created_at,
                    c.title as campaign_title, c.id as campaign_id,
                    u.name as donor_name, u.email as donor_email, u.eth_address as donor_eth_address
             FROM donations d
             JOIN campaigns c ON d.campaign_id = c.id
             LEFT JOIN users u ON d.donor_user_id = u.id
             ORDER BY d.created_at DESC`
        );
        res.status(200).json(rows);
    } catch (error) {
        console.error('Error fetching all donations:', error);
        res.status(500).json({ error: 'Database error while fetching donations.' });
    }
});

export default router;
