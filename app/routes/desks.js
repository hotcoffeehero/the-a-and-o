const express = require('express');
const pool = require('../database/connection');

const router = express.Router();

const deskConfig = {
    '/modern': {
        code: 'MOD',
        name: 'The Modern Desk',
        dates: 'Waterloo to September 11, 2001',
        description:
            'Covering the transformation of the modern world through revolution, industrialization, empire, global war, and the emergence of the contemporary age.'
    },

    '/early-modern': {
        code: 'EARLYMOD',
        name: 'The Early Modern Desk',
        dates: 'The Fall of Constantinople to Waterloo',
        description:
            'Covering exploration, religious upheaval, dynastic conflict, imperial expansion, revolution, and the emergence of the modern state.'
    },

    '/medieval': {
        code: 'MED',
        name: 'The Medieval Desk',
        dates: 'Fall of the Western Roman Empire to the Fall of Constantinople',
        description:
            'Covering kingdoms, crusades, dynasties, faith, commerce, conquest, and the transformation of Europe and the Near East throughout the Middle Ages.'
    },

    '/classical': {
        code: 'CLASS',
        name: 'The Classical Desk',
        dates: 'The Bronze Age to the Fall of the Western Roman Empire',
        description:
            'Covering the civilizations of the ancient world, from the earliest kingdoms of the Near East through the rise and fall of Greece and Rome.'
    }
};

async function renderDesk(req, res) {
    try {
        const desk = deskConfig[req.path];

        const result = await pool.query(
            `
            SELECT
                t.code,
                t.name,
                t.slug,
                t.description,
                t.sort_year,
                COUNT(a.article_id)::int AS article_count
            FROM topics t
            LEFT JOIN articles a
                ON a.topic_code = t.code
                AND a.status = 'published'
            WHERE t.desk_code = $1
            GROUP BY
                t.code,
                t.name,
                t.slug,
                t.description,
                t.sort_year
            ORDER BY
                t.sort_year NULLS LAST,
                t.name
            `,
            [desk.code]
        );

        res.render('desk', {
            desk: {
                name: desk.name,
                dates: desk.dates,
                description: desk.description
            },
            topics: result.rows
        });

    } catch (error) {
        console.error(error);
        res.status(500).send('Unable to load desk');
    }
}

router.get('/modern', renderDesk);
router.get('/early-modern', renderDesk);
router.get('/medieval', renderDesk);
router.get('/classical', renderDesk);

module.exports = router;