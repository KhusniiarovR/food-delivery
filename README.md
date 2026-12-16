# Food House

Food House is a web-based food ordering and delivery application developed as a database course project at AUCA.

The application is designed for a single café and provides separate interfaces for customers, staff, and administrators.

## Features

### Customer
- Browse the café menu and view product details.
- Filter products by category.
- Add products to the shopping cart.
- Place orders and select a payment method.
- Manage delivery addresses.
- View order history and order statuses.
- Leave, edit, and delete reviews for delivered orders.

### Staff
- View and manage customer orders.
- Update order statuses.
- Create, edit, and manage products.
- Manage product categories.
- Create and manage promotional codes.

### Administrator
- Access staff management functionality.
- View users and manage their roles.
- Manage the application's operational data.

## Technology Stack

**Frontend**
- HTML5
- CSS3
- JavaScript (Vanilla JS)

**Backend**
- Python
- FastAPI
- SQLAlchemy
- Pydantic
- Alembic
- JWT authentication
- Argon2 password hashing

**Database**
- PostgreSQL 18
- Psycopg 3

## Project Structure

```text
food-delivery/
├── backend/
│   ├── app/
│   │   ├── core/
│   │   ├── db/
│   │   ├── models/
│   │   ├── routers/
│   │   ├── schemas/
│   │   └── services/
│   ├── migrations/
│   │   └── versions/
│   └── requirements.txt
├── database/
│   ├── food_delivery_full.sql
│   ├── queries.sql
│   ├── schema.sql
│   └── seed.sql
├── frontend/
│   ├── customer/
│   ├── shared/
│   └── staff/
├── university_required/
├── alembic.ini
└── README.md
```

## Database

The application uses PostgreSQL.

The database contains the following main tables:

- `users` — customer, staff, and administrator accounts.
- `addresses` — customer delivery addresses.
- `categories` — product categories.
- `products` — café menu products.
- `orders` — customer orders.
- `order_items` — products included in orders.
- `order_status_history` — order status changes.
- `promotions` — promotional codes.
- `promotion_usages` — promotion usage records.
- `reviews` — customer reviews.

Database schema changes are managed through Alembic migrations.

![Database Diagram](./university_required/db_diagram_screenshot.png)

### Database backup

The `database/food_delivery_full.sql` file contains a PostgreSQL SQL dump with the database schema and data.

**Important:** Restore this dump only into a new, empty database. Do not import it into an existing database containing data.

After restoring the dump, apply the Alembic migrations to bring the schema up to the current project version.

## Installation and Setup

### 1. Requirements

Make sure the following software is installed:

- Python 3.12 or newer
- PostgreSQL 18
- Git
- A modern web browser

### 2. Clone the repository

```bash
git clone <repository-url>
cd food-delivery
```

### 3. Create a PostgreSQL database

Create a new empty database:

```bash
createdb food_delivery
```

If PostgreSQL requires a specific database user or administrator privileges, use the appropriate PostgreSQL account for your environment.

### 4. Restore the database

Restore the provided SQL dump into the newly created database:

```bash
psql -d food_delivery -f database/food_delivery_full.sql
```

The dump contains ownership statements for the PostgreSQL role `postgres`. If your PostgreSQL setup uses a different role, ensure that the required role exists and that the application user has appropriate database, table, and sequence permissions.

### 5. Configure environment variables

Navigate to the backend directory:

```bash
cd backend
```

Create a `.env` file:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=food_delivery
DB_USER=postgres
DB_PASSWORD=your_database_password

JWT_SECRET_KEY=replace_with_a_random_secret_at_least_32_characters
```

Use your actual PostgreSQL credentials. Generate a secure JWT secret and never commit `.env` to Git.

### 6. Install backend dependencies

Create and activate a virtual environment:

```bash
python -m venv .venv
source .venv/bin/activate
```

Install the dependencies:

```bash
pip install -r requirements.txt
```

### 7. Apply database migrations

While inside the `backend` directory with the virtual environment activated, run:

```bash
alembic upgrade head
```

This applies the migrations required by the current application version.

## Running the Application

### Backend

From the `backend` directory:

```bash
source .venv/bin/activate
uvicorn app.main:app --reload
```

The API will be available at:

```text
http://127.0.0.1:8000
```

### API Documentation

FastAPI automatically provides interactive API documentation:

```text
http://127.0.0.1:8000/docs
```

Additional endpoints:

- `/health` — application health check.
- `/db-check` — database connection check.

### Frontend

The frontend consists of static HTML, CSS, and JavaScript files.

You can run it using the VS Code Live Server extension or with the line below.

```text
python -m http.server 5500
```

The default customer interface URL is:

```text
http://localhost:5500/frontend/customer/index.html
```

## User Roles

| Role | Access |
|---|---|
| Customer | Menu, cart, checkout, addresses, order history, reviews |
| Staff | Orders, products, categories, promotions |
| Admin | Staff functionality and user role management |

Users can register through the customer interface. Staff and administrator accounts require the corresponding roles in the database.

## Security

- Passwords are hashed using Argon2.
- Authentication uses JWT access tokens.
- Role-based access control protects restricted endpoints.
- Database credentials and JWT secrets are stored in environment variables.

## Project Information

- **Project:** Food House
- **Course:** Database Course
- **Institution:** American University of Central Asia (AUCA)

## Oracle Certification
![Oracle certification screenshot](./university_required/oracle_certification.png)