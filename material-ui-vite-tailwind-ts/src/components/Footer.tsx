import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

export default function Footer() {
  return (
    <Box component="footer" className="py-4 text-center bg-gray-100 mt-8">
      <Typography variant="body2" color="text.secondary">
        © {new Date().getFullYear()} Meine App
      </Typography>
    </Box>
  );
}
