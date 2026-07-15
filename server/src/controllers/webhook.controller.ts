import { Request, Response } from 'express';
import { Webhook } from 'svix';

import { prisma } from '../config/prisma';

export const handleClerkWebhook = async (req: Request, res: Response) => {
  const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;
  
  if (!WEBHOOK_SECRET) {
    console.error('Missing CLERK_WEBHOOK_SECRET in .env');
    res.status(500).send('Error: Server Configuration Error');
    return;
  }

  // Get headers and body
  const svix_id = req.headers['svix-id'] as string;
  const svix_timestamp = req.headers['svix-timestamp'] as string;
  const svix_signature = req.headers['svix-signature'] as string;
  const payload = req.body;

  if (!svix_id || !svix_timestamp || !svix_signature) {
    res.status(400).send('Error: Missing svix headers');
    return;
  }

  const wh = new Webhook(WEBHOOK_SECRET);
  let evt: any;

  try {
    evt = wh.verify(payload, {
      'svix-id': svix_id,
      'svix-timestamp': svix_timestamp,
      'svix-signature': svix_signature,
    });
  } catch (err) {
    console.error('Error: Could not verify webhook:', err);
    res.status(400).send('Error: Verification error');
    return;
  }

  const eventType = evt.type;

  try {
    if (eventType === 'user.created') {
      const { id, email_addresses, first_name, last_name, image_url } = evt.data;
      
      const email = email_addresses && email_addresses.length > 0 ? email_addresses[0].email_address : '';
      const name = [first_name, last_name].filter(Boolean).join(' ') || 'Unknown User';

      await prisma.user.create({
        data: {
          clerkId: id,
          email,
          name,
          profileImage: image_url,
        }
      });
      console.log(`User created: ${id}`);
    }

    if (eventType === 'user.updated') {
      const { id, email_addresses, first_name, last_name, image_url } = evt.data;
      
      const email = email_addresses && email_addresses.length > 0 ? email_addresses[0].email_address : '';
      const name = [first_name, last_name].filter(Boolean).join(' ') || 'Unknown User';

      await prisma.user.update({
        where: { clerkId: id },
        data: {
          email,
          name,
          profileImage: image_url,
        }
      });
      console.log(`User updated: ${id}`);
    }

    if (eventType === 'user.deleted') {
      const { id } = evt.data;
      await prisma.user.delete({
        where: { clerkId: id }
      });
      console.log(`User deleted: ${id}`);
    }

    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error processing webhook:', error);
    res.status(500).send('Internal Server Error');
  }
};
