const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Send a message
exports.sendMessage = async (req, res) => {
    try {
        const { requestId, text } = req.body;
        const senderId = req.user.id;

        if (!requestId || !text) {
            return res.status(400).json({ message: 'requestId and text are required.' });
        }

        const request = await prisma.serviceRequest.findUnique({
            where: { id: parseInt(requestId) }
        });

        if (!request) {
            return res.status(404).json({ message: 'Service request not found.' });
        }

        if (request.requesterId !== senderId && request.helperId !== senderId) {
            return res.status(403).json({ message: 'You are not authorized to message on this request.' });
        }

        const message = await prisma.message.create({
            data: { requestId: parseInt(requestId), senderId, text },
            include: { sender: { select: { id: true, name: true } } }
        });

        res.status(201).json(message);
    } catch (error) {
        console.error('sendMessage error:', error);
        res.status(500).json({ message: 'Failed to send message.' });
    }
};

// Get messages for a specific request
exports.getMessages = async (req, res) => {
    try {
        const { requestId } = req.params;
        const userId = req.user.id;

        const request = await prisma.serviceRequest.findUnique({
            where: { id: parseInt(requestId) }
        });

        if (!request) return res.status(404).json({ message: 'Service request not found.' });

        if (request.requesterId !== userId && request.helperId !== userId) {
            return res.status(403).json({ message: 'Not authorized.' });
        }

        const messages = await prisma.message.findMany({
            where: { requestId: parseInt(requestId) },
            orderBy: { createdAt: 'asc' },
            include: { sender: { select: { id: true, name: true } } }
        });

        res.json(messages);
    } catch (error) {
        console.error('getMessages error:', error);
        res.status(500).json({ message: 'Failed to fetch messages.' });
    }
};

// Get all conversation threads for the current user
exports.getThreads = async (req, res) => {
    try {
        const userId = req.user.id;

        const requests = await prisma.serviceRequest.findMany({
            where: {
                status: { in: ['MATCHED', 'IN_PROGRESS', 'COMPLETED'] },
                OR: [{ requesterId: userId }, { helperId: userId }]
            },
            include: {
                requester: { select: { id: true, name: true } },
                helper:    { select: { id: true, name: true } },
                messages: {
                    orderBy: { createdAt: 'desc' },
                    take: 1,
                    include: { sender: { select: { id: true, name: true } } }
                }
            },
            orderBy: { updatedAt: 'desc' }
        });

        const threads = requests.map(r => {
            const isRequester = r.requesterId === userId;
            const otherPerson = isRequester ? r.helper : r.requester;
            const lastMsg = r.messages[0] || null;
            return {
                requestId: r.id,
                title: r.title,
                status: r.status,
                otherPerson: otherPerson || { id: null, name: 'Unknown' },
                lastMessage: lastMsg ? {
                    text: lastMsg.text,
                    createdAt: lastMsg.createdAt,
                    fromMe: lastMsg.senderId === userId
                } : null
            };
        });

        res.json(threads);
    } catch (error) {
        console.error('getThreads error:', error);
        res.status(500).json({ message: 'Failed to fetch threads.' });
    }
};
