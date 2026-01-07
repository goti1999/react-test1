import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import ExampleDataGrid from '../components/ExampleDataGrid';

export default function Home() {
  return (
    <Container maxWidth="md">
      <div className="my-8 text-center">
        <Typography variant="h3" component="h1" className="text-blue-600">
          Hello World
        </Typography>
      </div>
      <ExampleDataGrid />
    </Container>
  );
}