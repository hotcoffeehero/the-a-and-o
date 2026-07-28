const express = require('express');
const pool = require('../database/connection');

const router = express.Router();

const { folders: deskFolders } = require('../config/desks');


// ARTICLE VIEW
router.get('/article/:slug', async (req, res) => {
    try {
        const { slug } = req.params;

        const articleResult = await pool.query(
            `
            SELECT
                a.*,
                c.name AS correspondent,
                t.name AS topic_name,
                t.slug AS topic_slug
            FROM articles a
            JOIN correspondents c
                ON a.correspondent_code = c.code
            JOIN topics t
                ON a.topic_code = t.code
            WHERE a.slug = $1
            `,
            [slug]
        );

        if (articleResult.rows.length === 0) {
            return res.status(404).send('Article not found');
        }

        const article = articleResult.rows[0];

        article.desk_folder = deskFolders[article.desk_code];

        const timelineResult = await pool.query(
            `
            SELECT
                article_id,
                slug,
                headline,
                article_date
            FROM articles
            WHERE topic_code = $1
                AND status = 'published'
            ORDER BY article_date
            `,
            [article.topic_code]
        );

        const timeline = timelineResult.rows;

        const currentIndex = timeline.findIndex(
            item => item.slug === article.slug
        );

        const belt = [
            timeline[currentIndex - 2] || null,
            timeline[currentIndex - 1] || null,
            timeline[currentIndex] || null,
            timeline[currentIndex + 1] || null,
            timeline[currentIndex + 2] || null
        ];

        res.render('article', {
            article,
            timeline: belt
        });

    } catch (error) {
        console.error(error);
        res.status(500).send('Unable to load article');
    }
});

module.exports = router;