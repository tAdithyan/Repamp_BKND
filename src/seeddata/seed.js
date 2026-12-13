import 'dotenv/config';
import { MongoClient } from 'mongodb';



let SOURCE_MONGODB_URI="mongodb+srv://adithyanttech_db_user:ZcRe2ecBMBvusxZP@cluster0.hsmxnc1.mongodb.net/waste_management_db?retryWrites=true&w=majority&appName=Cluster0"

let DESTINATION_MONGODB_URI="mongodb+srv://isuperhero16_db_user:M1HAu9sl5LWJMKo3@cluster0.hqkzovr.mongodb.net"


const sourceClient = new MongoClient( SOURCE_MONGODB_URI );

const destinationClient = new MongoClient( DESTINATION_MONGODB_URI );

try {
  await sourceClient.connect();
  await destinationClient.connect();

  const source = sourceClient
    .db('waste_management_db')
    .collection('districts');

  const destination = destinationClient
    .db('Repamp')
    .collection('districts');

  const documents = await source.find({}).toArray();

  if (documents.length > 0) {
    await destination.insertMany(documents);
  }

  console.log(`Successfully copied ${documents.length} documents.`);
} catch (error) {
  console.error('Copy failed:', error);
} finally {
  await sourceClient.close();
  await destinationClient.close();
}