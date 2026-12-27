// Makes a model append-only: records can be created but not edited or deleted through the
// application. Used for incident notes and stock transactions.
module.exports = function appendOnly(schema, { message }) {
  function refuse(next) {
    next(new Error(message));
  }
  ['updateOne', 'updateMany', 'findOneAndUpdate', 'replaceOne', 'deleteOne', 'deleteMany', 'findOneAndDelete', 'findOneAndReplace'].forEach((op) =>
    schema.pre(op, { document: false, query: true }, refuse)
  );
  schema.pre('save', function blockEdits(next) {
    if (!this.isNew) return refuse(next);
    return next();
  });
  schema.pre('deleteOne', { document: true, query: false }, refuse);
};
