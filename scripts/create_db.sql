SELECT format(''CREATE DATABASE %I'', ''expensetracker'')
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = ''expensetracker'');
\gexec
