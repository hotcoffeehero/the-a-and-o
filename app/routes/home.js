const express = require('express');
const pool = require('../database/connection');

const router = express.Router();

const deskFolders = {
    CLASS: 'classical',
    MED: 'medieval',
    EARLYMOD: 'early-modern',
    MOD: 'modern'
};

// HOMEPAGE
router.get('/', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                a.article_id,
                a.headline,
                a.slug,
                a.topic_code,
                a.desk_code,
                a.article_date,
                a.excerpt,
                a.image_alt,
                c.name AS correspondent
            FROM articles a
            JOIN correspondents c
                ON a.correspondent_code = c.code
            WHERE a.status = 'published'
            ORDER BY a.created_at DESC
            LIMIT 100
        `);

        const articles = result.rows.map(article => ({
            ...article,
            desk_folder: deskFolders[article.desk_code]
        }));

        res.render('home', {
            articles
        });

    } catch (error) {
        console.error(error);
        res.status(500).send('Unable to load homepage');
    }
});

module.exports = router;