import { DataGrid, GridColDef, GridRowsProp } from '@mui/x-data-grid';

const columns: GridColDef[] = [
  { field: 'id', headerName: 'ID', width: 90 },
  { field: 'firstName', headerName: 'Vorname', width: 150 },
  { field: 'lastName', headerName: 'Nachname', width: 150 },
  { field: 'age', headerName: 'Alter', type: 'number', width: 110 },
];

const rows: GridRowsProp = [
  { id: 1, lastName: 'Müller', firstName: 'Max', age: 35 },
  { id: 2, lastName: 'Meier', firstName: 'Anna', age: 42 },
  { id: 3, lastName: 'Schmidt', firstName: 'Peter', age: 28 },
  { id: 4, lastName: 'Schneider', firstName: 'Julia', age: 31 },
];

export default function ExampleDataGrid() {
  return (
    <div style={{ height: 350, width: '100%' }}>
      <DataGrid
        rows={rows}
        columns={columns}
        pageSizeOptions={[5]}
        autoHeight
      />
    </div>
  );
}
