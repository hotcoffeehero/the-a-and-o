const express = require('express');
const pool = require('./app/database/connection');
const app = express();
const PORT = 3000;


const path = require('path');
//tell express to use ejs as the view engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'app', 'views'));

//Tell express where static files live
app.use(express.static(path.join(__dirname,'app', 'public')));



const deskRoutes = {
    MOD: '/modern',
    EARLYMOD: '/early-modern',
    MED: '/medieval',
    CLASS: '/classical'
};

//public/images/desk/topic folders - so images doesn't get overwhelmed with lists of files. 
const deskFolders = {
    CLASS: 'classical',
    MED: 'medieval',
    EARLYMOD: 'early-modern',
    MOD: 'modern'
};


// HOMEPAGE HOME.EJS
app.get('/', async (req, res) => {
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




//ARTICLE LIST INSIDE EACH topic
app.get('/topic/:slug', async (req, res) => {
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


//ARTICLE VIEW
app.get('/article/:slug', async (req, res) => {
    
    const {slug} = req.params;

    //Query the db and get the article
    const articleResult = await pool.query(
        `
        SELECT
            a.*,
            c.name AS correspondent,
            t.name AS topic_name
        FROM articles a
        JOIN correspondents c
            ON a.correspondent_code = c.code
        JOIN topics t
            ON a.topic_code = t.code
        WHERE a.slug = $1
        `, 
        [slug]);

        if (articleResult.rows.length === 0) {
            return res.status(404).send('Article not found');
        }

        //Store the article
        const article = articleResult.rows[0];

        //public/images/folders -- so images isn't full of hundreds of unorganized topics
        article.desk_folder = deskFolders[article.desk_code]
      

        //Get every article in the topic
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
        )

        const timeline = timelineResult.rows;

        //Find the current article
        const currentIndex = timeline.findIndex(
            item => item.slug === article.slug
        );

        // Build the five belt positions
        const belt = [
            timeline[currentIndex - 2] || null,
            timeline[currentIndex - 1] || null,
            timeline[currentIndex],
            timeline[currentIndex + 1] || null,
            timeline[currentIndex + 2] || null
        ];


        res.render('article', {
            article: article,
            timeline: belt
        });

});

// MODERN DESK
app.get('/modern', async (req, res) => {
    const result = await pool.query(`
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
    `, ['MOD']);

    res.render('desk', {
        desk: {
            name: 'The Modern Desk',
            dates: 'Waterloo to September 11, 2001',
            description: 'Covering the transformation of the modern world through revolution, industrialization, empire, global war, and the emergence of the contemporary age.'
        },
        topics: result.rows
    });
});


// EARLY MODERN DESK
app.get('/early-modern', async (req, res) => {
    const result = await pool.query(`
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
    `, ['EARLYMOD']);

    res.render('desk', {
        desk: {
            name: 'The Early Modern Desk',
            dates: 'The Fall of Constantinople to Waterloo',
            description: 'Covering exploration, religious upheaval, dynastic conflict, imperial expansion, revolution, and the emergence of the modern state.'
        },
        topics: result.rows
    });
});


// MEDIEVAL DESK
app.get('/medieval', async (req, res) => {
    const result = await pool.query(`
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
    `, ['MED']);

    res.render('desk', {
        desk: {
            name: 'The Medieval Desk',
            dates: 'Fall of the Western Roman Empire to the Fall of Constantinople',
            description: 'Covering kingdoms, crusades, dynasties, faith, commerce, conquest, and the transformation of Europe and the Near East throughout the Middle Ages.'
        },
        topics: result.rows
    });
});


// CLASSICAL DESK
app.get('/classical', async (req, res) => {
    const result = await pool.query(`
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
    `, ['CLASS']);

    res.render('desk', {
        desk: {
            name: 'The Classical Desk',
            dates: 'The Bronze Age to the Fall of the Western Roman Empire',
            description: 'Covering the civilizations of the ancient world, from the earliest kingdoms of the Near East through the rise and fall of Greece and Rome.'
        },
        topics: result.rows
    });
});





app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});