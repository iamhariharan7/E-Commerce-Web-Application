# Deployment Guide for Personal Portfolio

This document outlines how to deploy your Flask backend and Static frontend to production hosting platforms. 

## 1. Project Structure

The project uses a monorepo structure where the Flask backend directly serves the static frontend assets. This makes deployment incredibly simple since both frontend and backend are housed in the same container/service.

- `frontend/`: Contains `index.html`, `styles.css`, and `app.js`.
- `backend/`: Contains the Flask API (`app.py`, `routes.py`, `models.py`) and handles database operations.

## 2. Deploying on Heroku (Backend & Frontend)

Heroku is a popular platform that can easily run our Python backend, which in turn will serve the frontend automatically.

### Prerequisites
1. Create a free account on [Heroku](https://heroku.com).
2. Install the [Heroku CLI](https://devcenter.heroku.com/articles/heroku-cli).
3. Ensure your project is initialized as a Git repository.

### Step-by-Step Guide

1. **Create a `Procfile`**
   In the root of your project, create a file named `Procfile` (no extension) with the following content:
   ```text
   web: gunicorn backend.app:app
   ```
   *Note: You will need to add `gunicorn` to your `backend/requirements.txt`.*

2. **Login to Heroku and Create an App**
   Run the following commands in your terminal:
   ```bash
   heroku login
   heroku create your-portfolio-app-name
   ```

3. **Add PostgreSQL Database**
   Heroku provides a free tier PostgreSQL database which we can attach to our app.
   ```bash
   heroku addons:create heroku-postgresql:mini
   ```
   This automatically sets the `DATABASE_URL` environment variable for your app, which our `config.py` is already built to detect and use!

4. **Add `psycopg2` to requirements**
   Since Heroku uses PostgreSQL, you need the Postgres driver. Add `psycopg2-binary` to your `backend/requirements.txt`.

5. **Deploy the Code**
   Commit your changes and push to Heroku:
   ```bash
   git add .
   git commit -m "Prepare for Heroku deployment"
   git push heroku main
   ```

6. **Seed the Production Database**
   Once deployed, seed your new Heroku Postgres database with the initial projects:
   ```bash
   heroku run python -m backend.seed
   ```

7. **Visit your site!**
   ```bash
   heroku open
   ```

## 3. Alternative: Decoupled Deployment (Vercel & Render)

If you prefer to host your Frontend and Backend separately:

1. **Frontend on Vercel/Netlify**: 
   - Point Vercel to your `frontend/` directory. It will instantly host your HTML/CSS/JS globally on a CDN.
   - *Important*: You must update `API_URL` in `app.js` from `''` to the URL of your live backend (e.g., `https://my-backend.onrender.com`).

2. **Backend on Render**:
   - Create a Web Service on Render pointing to your GitHub repository.
   - Use the build command `pip install -r backend/requirements.txt`.
   - Use the start command `gunicorn backend.app:app`.
   - Add a managed PostgreSQL database on Render and set the `DATABASE_URL` environment variable in your Web Service settings.

---

### Security Note
Remember to set a strong custom `SECRET_KEY` environment variable in your production environment!
