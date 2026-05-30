const dotenv = require('dotenv').config();
const express = require('express');
const {Pool} = require('pg');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const app = express();

const pool = new Pool({
user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_DATABASE,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
});

// middleware nya
app.use (express.json());

//ROUTE NYA (read)
app.get('/api/reservation', async (req,res) => {
    try{
        const result = await pool.query ('SELECT * FROM reservation');
        res.status (200).json ({
            success: true,
            data: result.rows,
        })

    } catch (error) { 
        console.error ('gagal ambil data', error)
        res.status(500).json({
            success: false,
            message: ('terjadi kesalahan server')
        })
    }
});

//create
app.post ('/api/reservation', async (req,res) => {
    try {
        const {nama_cust, tanggal, waktu, jumlah_orang, baby_chair_qty, no_hp} = req.body
        const result = await pool.query(
            'INSERT INTO reservation(nama_cust, tanggal, waktu, jumlah_orang, baby_chair_qty, no_hp) VALUES ( $1,$2,$3,$4,$5,$6) RETURNING *',
            [nama_cust,tanggal, waktu, jumlah_orang, baby_chair_qty, no_hp ]
        )
       res.status (201).json ({
        success: true,
        data: result.rows[0],
        message: 'customer berhasil ditambah'
       })

    } catch (error) {
        console.error ('gagal masukin data', error);
        res.status (500).json ({
            success: false,
            message: 'server bermasalah'})

    }

})

app.post('/api/reservation/register', async (req,res) =>{
    const {username, password,role} = req.body;

    try{
        const userExist = await pool.query ('SELECT * FROM users WHERE username = $1', [username]);
        if(userExist.rows.length > 0){
            return res.status (400).json ({
                success: false,
                message: 'username udah ada mas'

            });
        }
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const newUser = await pool.query (
            'INSERT INTO users (username, password, role) VALUES ($1, $2, $3) RETURNING id, username, role',
            [username, hashedPassword, role || 'staff' ] 
        );
        res.status(201).json({
            success: true,
            message: 'user berhasil didaftarkan',
            data: newUser.rows[0] 
        })

    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            success: false,
            message: 'gagal melakukan registrasi'
        });
    }
});

app.post ('/api/reservation/login', async (req, res) =>{
    const {username, password} = req.body;

    try{
        const result = await pool.query(
            'SELECT * FROM users WHERE username = $1', [username]);
        if (result.rows.length === 0){
            return res.status(400).json ({
                success: false,
                message: 'username atau password salah'
            });
        }
        const user = result.rows[0];

        const isMatch = await bcrypt.compare (password, user.password);
        if (!isMatch){
            return res.status(400).json({
                success: false,
                message: 'username atau password salah'
            });
        }

         const token = jwt.sign(
            {id: user.id, username: user.name, role: user.role },
            process.env.JWT_SECRET, {expiresIn: '1h'}
         );
         res.json ({
            success: true,
            message: 'login sukses, nih token nya',
            token: token
         });
        } catch(error){
            console.error(error.message);
            res.status(500).json({
                success: false,
                message: 'terjadi kesalahan pada server'
            });
        }    
});


//UPDATE
app.put('/api/reservation/:id', async (req,res) => {
    try {
        const {nama_cust, tanggal, waktu, jumlah_orang, baby_chair_qty, no_hp} = req.body
        const {id} = req.params 
        const result = await pool.query (
            'UPDATE reservation SET nama_cust=$1, tanggal=$2, waktu=$3, jumlah_orang=$4, baby_chair_qty=$5, no_hp=$6 WHERE id=$7 RETURNING *',
            [nama_cust,tanggal, waktu, jumlah_orang, baby_chair_qty, no_hp, id ]
        )
        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Data tidak ditemukan atau gagal diubah'
            });
        } res.status(200).json({
            success: true,
            data: result.rows[0],
            message: 'Data berhasil diubah'
        });
        
    } catch (error){
        console.error ('gagal rubah data', error);
        res.status (500).json ({
            success: false,
            message: 'server bermasalah'
        })
    }

});

app.delete ('/api/reservation/:id', async (req, res) => {
    try {
        const  {id} = req.params 
        const result = await pool.query (
            'DELETE FROM reservation WHERE id = $1 RETURNING*', [id] 
            
        )
        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Data tidak ditemukan atau sudah dihapus'
            });
        }
        res.status(200).json({
            success: true,
            data: result.rows[0],
            message: 'Data berhasil dihapus'
        });

    } catch (error) {
        console.error('Error saat hapus data:', error);
        
        res.status(500).json({
            success: false,
            message: 'Server bermasalah'
        });
    }
});

app.listen (8000, () => {
    console.log ('port jalan di 8000 mas')
});