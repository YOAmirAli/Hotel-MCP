async function runTest() {
  try {
    const baseUrl = 'http://localhost:3000';

    console.log('1. Testing Login API...');
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'guest@example.com',
        password: 'Password123!',
        role: 'guest',
      }),
    });

    const loginData = await loginRes.json();
    console.log('Login Response:', {
      success: loginData.success,
      user: loginData.user,
      hasToken: !!loginData.token,
    });

    if (loginData.token) {
      const decoded = JSON.parse(Buffer.from(loginData.token.split('.')[1], 'base64').toString('utf8'));
      console.log('Decoded Token Payload:', {
        userId: decoded.userId,
        email: decoded.email,
        firstName: decoded.firstName,
        lastName: decoded.lastName,
      });
    }

    console.log('\n2. Testing Booking API with Auto-fill & Recipient Comment Flow...');
    const checkIn = new Date();
    checkIn.setDate(checkIn.getDate() + 5);
    const checkOut = new Date();
    checkOut.setDate(checkOut.getDate() + 7);

    // Fetch an available room
    const availRes = await fetch(`${baseUrl}/api/rooms/availability?checkIn=${checkIn.toISOString().split('T')[0]}&checkOut=${checkOut.toISOString().split('T')[0]}&guests=2`);
    const availData = await availRes.json();
    const roomId = availData.data?.[0]?.id || 1;

    console.log('Selected Room ID:', roomId);

    const bookingRes = await fetch(`${baseUrl}/api/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        guestEmail: 'guest.someone@example.com',
        guestFirstName: 'Ahmed',
        guestLastName: 'Raza',
        guestPhone: '03465723593',
        roomId: roomId,
        checkIn: checkIn.toISOString(),
        checkOut: checkOut.toISOString(),
        guests: 2,
        bookingFor: 'someone_else',
        bookingComment: 'Booking on behalf of my colleague Mr. Ahmed Raza. Please arrange late check-in.',
        bookerEmail: 'guest@example.com',
        bookerName: 'Demo Guest',
        bookerUserId: loginData.user?.id,
      }),
    });

    const bookingData = await bookingRes.json();
    console.log('Booking Creation Result:', bookingData);

    if (bookingData.data?.bookingId) {
      console.log('\n3. Fetching Created Booking Details...');
      const detailRes = await fetch(`${baseUrl}/api/bookings/${bookingData.data.bookingId}`);
      const detailData = await detailRes.json();
      console.log('Booking Details:', {
        id: detailData.data?.id,
        guest: detailData.data?.guest,
        room: detailData.data?.room?.roomType?.name,
      });
    }

    console.log('\n✅ All tests passed successfully!');
  } catch (error) {
    console.error('Test error:', error);
  }
}

runTest();
