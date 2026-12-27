const express = require('express')
const router = express.Router()
const loginLayout = "layouts/login"

router.get('/', (req, res) => {
    res.render('login',  { layout: loginLayout })
})




module.exports = router