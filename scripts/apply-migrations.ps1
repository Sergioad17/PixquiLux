param(
  [string]$Container = 'pixquilux-db',
  [string]$Database = 'pixquilux',
  [string]$User = 'postgres'
)

$ErrorActionPreference = 'Stop'

$files = Get-ChildItem -Path 'Database/migrations' -Filter '*.sql' | Sort-Object Name
if (-not $files) { throw 'No se encontraron migraciones en Database/migrations' }

function ExecSql([string]$sql) {
  docker exec $Container psql -U $User -d $Database -v ON_ERROR_STOP=1 -c $sql | Out-Null
}

ExecSql "CREATE TABLE IF NOT EXISTS alumbrado.schema_migrations (migration_name VARCHAR(255) PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now());"

# Marcación segura de baseline si ya existe esquema productivo
$baseline = @('001_alumbrado_schema.sql','002_poles_module_seed.sql','003_pix_legacy_seed.sql')
$orgExists = docker exec $Container psql -U $User -d $Database -t -A -c "SELECT to_regclass('alumbrado.organizations') IS NOT NULL;"
if ($orgExists.Trim() -eq 't') {
  foreach ($b in $baseline) {
    ExecSql "INSERT INTO alumbrado.schema_migrations (migration_name) VALUES ('$b') ON CONFLICT DO NOTHING;"
  }
}

foreach ($file in $files) {
  $name = $file.Name
  $applied = docker exec $Container psql -U $User -d $Database -t -A -c "SELECT EXISTS(SELECT 1 FROM alumbrado.schema_migrations WHERE migration_name = '$name');"
  if ($applied.Trim() -eq 't') {
    Write-Host "[SKIP] $name"
    continue
  }

  Write-Host "[APPLY] $name"
  docker cp $file.FullName "${Container}:/tmp/$name"
  docker exec $Container psql -U $User -d $Database -v ON_ERROR_STOP=1 -f "/tmp/$name"
  ExecSql "INSERT INTO alumbrado.schema_migrations (migration_name) VALUES ('$name');"
}

Write-Host 'Migraciones aplicadas correctamente.'
