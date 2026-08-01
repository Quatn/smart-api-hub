QuanNM105 Smart API Hub long assignment
===

# Installation

## Using Docker (production mode)

### Requirements

- Docker
- Docker Compose

### Environment variables

Create a file named `.env` in the root directory of the project (same directory as compose.yml) and add the variables included in the example-env.txt file.

## Using Node.js (development mode)

### Requirements

- Node (22+)
- NPM
- PostgreSQL Database

> WARNING: The api currently can't handle the edge case of creating resources for tables that do not exist in the migration AND was not created by the api. It is heavily recommended to use an empty database for the development mode of the project.

### Environment variables

Create a file named `.env.development` in the BE directory and add the variables included in the example-env.txt file.

### Installing dependencies

Run `npm install` in the `BE` directory.


# API-Level Database migration

For both the Docker and Node.js setup, create or edit a file named `schema.json` or `db.json` in the `BE` directory. The migration should run automatically when the server starts.

> WARNING: The api-level migration will not overwrite existing tables in the database, it will only create new tables for resources that do not exist in the database.
> Clean your database before using the migration (can be done using `docker compose down -v` if using the compose method).


# Running the project

## Using Docker (production mode)

Run `docker compose up` within the directory of the project.

The api will run at port `4000` by default.

## Using Node.js (development mode)

Run `npm run dev` in the `BE` directory.

The api will run at port `8080` by default.

# Testing the project (development mode only)

Run `npm run test` in the `BE` directory.


# Description of the project

A simple REST API that aims to mimic the functionality of json-server using Express and PostgreSQL.

## Features

- Automatic database migration using `schema.json` or `db.json`
- Authentication using JSON Web Tokens (JWT)
- GET arbitrary resources at `/:resource`, with optional advanced filtering, sorting, and pagination (similar to json-server 0.17.x's rules).
- POST arbitrary resources at `/:resource`, which will *create new a table for the resource* if it does not exist.
- PUT and PATCH *existing* resources at `/:resource/:id`.
- Request validation for POST, PUT, and PATCH requests using Zod.
- DELETE existing resources at `/:resource/:id`.

Additionally:
- API documentation at `/api-docs`.
- Record successful C/U/D operations to the `audit_logs` table.

### Type Inference

The process of database migration or creating a new table using `POST /:resource` will infer the type for the columns of the database table based on the data that is being inserted. 

Ambiguous types will effectively be stored as `any` type and will be narrowed down in subsequence operation.

Example:
````
POST /brand_new_table
{
    "name": "Resource 1", # inferred as string, stored as text on the database
    "count": 10, # inferred as number, stored as double precision on the database
    "ambiguous_field": null # cannot be inferred, stored as null (nullable bool) on the database
}
````

Then:
````
POST /brand_new_table
{
    "name": "Resource 2",
    "count": 11,
    "ambiguous_field": "new val" # alter the table to now store this field as text
}
````
OR:
````
PATCH /brand_new_table/1
{
    "ambiguous_field": "new val" # also alter the table
}
````

Now:
````
POST /brand_new_table
{
    "name": "Resource 3",
    "count": 12,
    "ambiguous_field": 1 # validation fails since the field is now inferred as a text field
}
````

## Feature Flows

### Authentication

The api recognizes any user with am email and hashed password to be registered. Any users added by database migration or by `POST /users` may not include an email or hashed password, so they may not be recognized as registered, cannot be used to register, and cannot be used to login.

1. Register a user with `POST /auth/register`:
````json
{
    "email": "jane.smith2@example.com",
    "password": "SecurePassword123",
    "role": "user"
}
````

2. Login with `POST /auth/login`:
````json
{
    "email": "jane.smith2@example.com",
    "password": "SecurePassword123"
}
````

3. Get the access token returned by the login response and add it to the `Authorization` header of all subsequent requests as a Bearer token.

Users with authenticated access tokens can perform CUD operations on resources, and user with admin access can perform delete operations on resources.
