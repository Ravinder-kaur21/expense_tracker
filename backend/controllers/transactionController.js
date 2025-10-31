const Transaction = require('../models/Transaction');

exports.getTransactions = async (req, res) => {
  try {
    const transactions = await Transaction.find({ userId: req.user.id }).sort({ date: -1 });
    res.json(transactions);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
};

exports.addTransaction = async (req, res) => {
  const { amount, type, category, description, date } = req.body;
  try {
    const tx = new Transaction({
      userId: req.user.id,
      amount,
      type,
      category,
      description,
      date: date || Date.now()
    });
    await tx.save();
    res.json(tx);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
};

exports.updateTransaction = async (req, res) => {
  const { id } = req.params;
  const { amount, type, category, description, date } = req.body;
  try {
    let tx = await Transaction.findById(id);
    if (!tx) return res.status(404).json({ msg: 'Transaction not found' });
    if (tx.userId.toString() !== req.user.id) return res.status(403).json({ msg: 'Unauthorized' });

    tx.amount = amount ?? tx.amount;
    tx.type = type ?? tx.type;
    tx.category = category ?? tx.category;
    tx.description = description ?? tx.description;
    tx.date = date ?? tx.date;

    await tx.save();
    res.json(tx);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
};

exports.deleteTransaction = async (req, res) => {
  const { id } = req.params;
  try {
    const tx = await Transaction.findById(id);
    if (!tx) return res.status(404).json({ msg: 'Transaction not found' });
    if (tx.userId.toString() !== req.user.id) return res.status(403).json({ msg: 'Unauthorized' });

    await tx.remove();
    res.json({ msg: 'Transaction removed' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
};
