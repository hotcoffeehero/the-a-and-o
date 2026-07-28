const express = require('express');
const pool = require('../database/connection');

const router = express.Router();

const {
    folders: deskFolders,
    routes: deskRoutes
} = require('../config/desks');

// ARTICLE LIST INSIDE EACH TOPIC
router.get('/topic/:slug', async (req, res) => {
    try {
        const { slug } = req.params;

        const topicResult = await pool.query(
            `
            SELECT
                t.code,
                t.name,
                t.slug,
                t.description,
                t.desk_code,
                d.name AS desk_name
            FROM topics t
            JOIN desks d
                ON t.desk_code = d.code
            WHERE t.slug = $1
            `,
            [slug]
        );

        if (topicResult.rows.length === 0) {
            return res.status(404).send('Topic not found');
        }

        const topic = topicResult.rows[0];

        topic.desk_url = deskRoutes[topic.desk_code];
        topic.desk_folder = deskFolders[topic.desk_code];

        const articlesResult = await pool.query(
            `
            SELECT
                a.article_id,
                a.headline,
                a.slug,
                a.article_date,
                a.excerpt,
                a.location,
                a.image_alt,
                a.topic_code,
                c.name AS correspondent
            FROM articles a
            JOIN correspondents c
                ON a.correspondent_code = c.code
            WHERE (
                a.topic_code = $1
                OR a.topic_code IN (
                    SELECT code
                    FROM topics
                    WHERE parent_code = $1
                )
                OR EXISTS (
                SELECT 1
                FROM article_topics at
                WHERE at.article_id = a.article_id
                    AND at.topic_code = $1
                    )
                )
            AND a.status = 'published'
            ORDER BY
                a.article_date ASC,
                a.article_id ASC
            `,
            [topic.code]
        );

        res.render('article-list', {
            topic,
            articles: articlesResult.rows
        });

    } catch (error) {
        console.error(error);
        res.status(500).send('Unable to load topic');
    }
});

module.exports = router;