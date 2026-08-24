require('dotenv').config()
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

const comprehensiveFoodMenu = [
  // Breakfast
  {
    name: 'Traditional Pakistani Halwa Puri & Chana Platter',
    category: 'breakfast',
    price: 850,
    description: 'Freshly fried golden puffed puris served with aromatic semolina halwa, spiced chickpea curry, mixed mango pickle, and fresh mint chutney.',
  },
  {
    name: 'Luxe Continental Breakfast Sanctuary',
    category: 'breakfast',
    price: 1450,
    description: 'Farm-fresh scrambled eggs, toasted buttered sourdough, grilled chicken sausages, sautéed button mushrooms, roasted herb tomatoes, and fresh juice.',
  },
  {
    name: 'Signature Eggs Benedict with Smoked Salmon',
    category: 'breakfast',
    price: 1950,
    description: 'Poached organic eggs layered on toasted English muffins with Norwegian smoked salmon, baby spinach, and velvety citrus hollandaise reduction.',
  },
  {
    name: 'Organic Mountain Honey & Granola Greek Yogurt Bowl',
    category: 'breakfast',
    price: 950,
    description: 'Thick creamy Greek yogurt topped with raw Swat mountain honey, house-roasted chia seed granola, roasted almonds, and seasonal berries.',
  },

  // Lunch
  {
    name: 'Royal Hyderabadi Dum Mutton Biryani',
    category: 'lunch',
    price: 2400,
    description: 'Aged long-grain basmati rice slow-cooked in sealed clay pot with tender marinated lamb, saffron, brown onions, served with zeera raita and kachumber salad.',
  },
  {
    name: 'Clay-Oven Chicken Makhani Butter Masala',
    category: 'lunch',
    price: 1950,
    description: 'Char-grilled tandoori chicken simmered in rich velvety tomato, cashew, and butter sauce with fresh cream and coriander, paired with tandoori garlic naan.',
  },
  {
    name: 'Wild Forest Mushroom & Truffle Risotto',
    category: 'lunch',
    price: 2200,
    description: 'Creamy slow-cooked Arborio rice folded with sautéed porcini and button mushrooms, 24-month aged parmesan cheese, and black truffle oil infusion.',
  },
  {
    name: 'Pan-Seared Mediterranean Seabass Fillet',
    category: 'lunch',
    price: 2800,
    description: 'Crispy skin fresh sea bass served over garlic mashed potatoes, charred baby carrots, buttered asparagus, and lemon caper emulsion.',
  },

  // Dinner
  {
    name: 'Prime Cut Charbroiled Beef Tenderloin Steak',
    category: 'dinner',
    price: 3600,
    description: '250g prime grass-fed beef fillet grilled to medium temperature, served with crushed black peppercorn reduction, rosemary roasted potatoes, and seasonal vegetables.',
  },
  {
    name: 'Authentic Peshawar Shinwari Lamb Karahi',
    category: 'dinner',
    price: 3200,
    description: 'Tender mountain lamb cooked traditionally in pure fat with vine-ripened tomatoes, green chilies, coarse black pepper, and ginger slivers.',
  },
  {
    name: 'Handcrafted Fettuccine Alfredo with Grilled Chicken',
    category: 'dinner',
    price: 1850,
    description: 'Fresh artisanal fettuccine pasta tossed in a rich parmesan and roasted garlic cream sauce, topped with sliced herb-marinated chicken breast.',
  },
  {
    name: 'Atlantic Salmon with Dill Lemon Herb Glaze',
    category: 'dinner',
    price: 3900,
    description: 'Pan-roasted Atlantic salmon steak resting on cauliflower silk puree, braised leeks, and a delicate white wine dill reduction.',
  },

  // Snacks & Quick Bites
  {
    name: 'Luxe Triple-Decker Club Sandwich & Truffle Fries',
    category: 'snack',
    price: 1350,
    description: 'Toasted brioche layered with roasted chicken breast, smoked turkey bacon, fried egg, aged cheddar, crisp lettuce, and served with truffle parmesan fries.',
  },
  {
    name: 'Gourmet Smashed Angus Cheeseburger',
    category: 'snack',
    price: 1650,
    description: 'Double Angus beef patties smashed with caramelized onions, melted Monterey Jack cheese, dill pickles, and secret house burger sauce on toasted brioche.',
  },
  {
    name: 'Crispy Buttermilk Chicken Sliders with Sriracha Slaw',
    category: 'snack',
    price: 1250,
    description: 'Trio of crispy fried chicken thigh sliders topped with spicy cabbage slaw, pickled jalapeños, and honey sriracha aioli on soft mini brioche buns.',
  },

  // Desserts
  {
    name: 'Warm Belgian Dark Chocolate Molten Lava Cake',
    category: 'dessert',
    price: 950,
    description: 'Warm chocolate fondant with a flowing rich Belgian chocolate center, accompanied by a scoop of Madagascar vanilla bean gelato and berry coulis.',
  },
  {
    name: 'Traditional Royal Zafrani Shahi Kheer',
    category: 'dessert',
    price: 650,
    description: 'Slow-simmered basmati rice pudding infused with pure Kashmiri saffron, green cardamom, roasted pistachios, sliced almonds, and edible silver vark.',
  },
  {
    name: 'New York Classic Baked Berry Cheesecake',
    category: 'dessert',
    price: 850,
    description: 'Creamy Philadelphia style baked cheesecake on a golden graham cracker crust, finished with a fresh wild strawberry and blackberry reduction.',
  },

  // Beverages
  {
    name: 'Authentic Kashmiri Gulabi Pink Tea',
    category: 'beverage',
    price: 450,
    description: 'Traditional pink tea slow-brewed with Kashmiri tea leaves, fresh whole milk, crushed pistachios, cardamom, and roasted almond slivers.',
  },
  {
    name: 'Artisanal Roasted Single-Origin Cappuccino / Latte',
    category: 'beverage',
    price: 550,
    description: 'Double shot of freshly extracted premium Arabica beans with micro-foamed velvety steamed milk and a dusting of cocoa.',
  },
  {
    name: 'Fresh Crushed Ice Mint Margarita',
    category: 'beverage',
    price: 480,
    description: 'Blended fresh garden mint leaves, freshly squeezed lime juice, Himalayan black salt, cane sugar, and sparkling soda over crushed ice.',
  },
]

async function seedAllHotelsFood() {
  const hotels = await prisma.hotel.findMany()
  console.log(`Found ${hotels.length} hotels in database.`)

  for (const hotel of hotels) {
    console.log(`\nProcessing Hotel ID ${hotel.id}: ${hotel.name}...`)

    // Enable dining facilities
    await prisma.hotel.update({
      where: { id: hotel.id },
      data: {
        hasDining: true,
        diningFacilities: [
          'Breakfast',
          'Lunch',
          'Dinner',
          '24/7 In-Room Dining',
          'Beverages & Cafeteria',
          'Dessert Bar',
        ],
      },
    })

    // Delete previous food items to make sure clean, diverse items are set
    await prisma.foodItem.deleteMany({
      where: { hotelId: hotel.id },
    })

    // Insert all comprehensive food items
    for (const item of comprehensiveFoodMenu) {
      await prisma.foodItem.create({
        data: {
          hotelId: hotel.id,
          name: item.name,
          category: item.category,
          price: item.price,
          description: item.description,
          imageUrl: null, // No image needed as requested!
          isAvailable: true,
        },
      })
    }

    console.log(`✅ Seeded ${comprehensiveFoodMenu.length} food items for Hotel ${hotel.name}`)
  }

  console.log('\n🎉 ALL HOTELS IN DATABASE NOW HAVE COMPLETE DIVERSE FOOD MENUS!')
}

seedAllHotelsFood()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
