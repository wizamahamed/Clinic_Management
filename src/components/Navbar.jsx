import { Navbar as BSNavbar, Container } from 'react-bootstrap'

const Navbar = () => {
  return (
    <BSNavbar bg="primary" variant="dark" expand="lg">
      <Container fluid>
        <BSNavbar.Brand href="#">
          <i className="fas fa-clinic-medical me-2"></i>
          Clinic Management System
        </BSNavbar.Brand>
      </Container>
    </BSNavbar>
  )
}

export default Navbar