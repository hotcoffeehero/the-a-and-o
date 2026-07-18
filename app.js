const express = require('express');
const path = require('path');

const homeRoutes = require('./app/routes/home');
const topicRoutes = require('./app/routes/topics');
const deskRoutes = require('./app/routes/desks');
const articleRoutes = require('./app/routes/articles');

const app = express();
const PORT = 3000;

//tell express to use ejs as the view engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'app', 'views'));
//Tell express where static files live
app.use(express.static(path.join(__dirname,'app', 'public')));

//Routes
app.use(homeRoutes);
app.use(topicRoutes);
app.use(deskRoutes);
app.use(articleRoutes);


app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});