import {Pool} from 'pg'
import dotenv from 'dotenv'

dotenv.config()
// use pool to establish the connection with the db

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
})

pool.on('connect',() =>{
    console.log("connected to PostgreSQL_database")
});

export default pool;