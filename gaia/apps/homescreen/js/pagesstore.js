/* global Datastore */
'use strict';

(function(exports) {
  function PagesStore(name) {
    this.name = name;
  }

  PagesStore.prototype = Object.create(Datastore.prototype);

  PagesStore.prototype.DB_VERSION = 1;

  PagesStore.prototype.set = function(data) {
    data.id = data.url;
    return Datastore.prototype.set.call(this, data);
  };

  PagesStore.prototype.onChange = function(event) {
    // A Places write can be just a favicon update. Keep other cards on screen.
    if (!['add', 'update', 'updated', 'added', 'remove', 'removed'].includes(event.operation) ||
        event.id == null) {
      return Datastore.prototype.onChange.call(this, event);
    }
    const refresh = async () => {
      const page = await this.datastore.get(event.id);
      if (page) await this.set(page);
      else await this.remove(event.id);
    };
    this._syncQueue = (this._syncQueue || Promise.resolve()).then(refresh, refresh);
    this._syncQueue.catch(error => console.error('Cannot update pinned page', error));
  };

  PagesStore.prototype.getAll = function() {
    var filter = (value) => value.data && value.data.pinned;
    return Datastore.prototype.getAll.call(this, filter);
  };

  exports.PagesStore = PagesStore;

}(window));
