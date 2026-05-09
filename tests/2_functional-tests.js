'use strict';

const chaiHttp = require('chai-http');
const chai = require('chai');
const assert = chai.assert;
const server = require('../server');

chai.use(chaiHttp);

suite('Functional Tests', function () {

	const testBoard = 'testboard';
	let threadId;
	let replyId;

	test('Creating a new thread: POST request to /api/threads/{board}', function (done) {
		chai.request(server)
			.post('/api/threads/' + testBoard)
			.send({
				text: 'Test thread',
				delete_password: 'testpass'
			})
			.end(function (err, res) {
				assert.equal(res.status, 200);
				done();
			});
	});

	test('Viewing the 10 most recent threads with 3 replies each: GET request to /api/threads/{board}', function (done) {
		chai.request(server)
			.get('/api/threads/' + testBoard)
			.end(function (err, res) {
				assert.equal(res.status, 200);
				assert.isArray(res.body);
				assert.isAtMost(res.body.length, 10);

				const thread = res.body[0];

				assert.property(thread, '_id');
				assert.property(thread, 'text');
				assert.property(thread, 'created_on');
				assert.property(thread, 'bumped_on');
				assert.property(thread, 'replies');

				assert.notProperty(thread, 'delete_password');
				assert.notProperty(thread, 'reported');

				threadId = thread._id;

				done();
			});
	});

	test('Deleting a thread with the incorrect password: DELETE request to /api/threads/{board} with an invalid delete_password', function (done) {
		chai.request(server)
			.delete('/api/threads/' + testBoard)
			.send({
				thread_id: threadId,
				delete_password: 'wrongpass'
			})
			.end(function (err, res) {
				assert.equal(res.text, 'incorrect password');
				done();
			});
	});

	test('Deleting a thread with the correct password: DELETE request to /api/threads/{board} with a valid delete_password', function (done) {
		chai.request(server)
			.post('/api/threads/' + testBoard)
			.send({
				text: 'Thread to delete',
				delete_password: 'deletepass'
			})
			.end(function () {
				chai.request(server)
					.get('/api/threads/' + testBoard)
					.end(function (err, res) {
						const tempThreadId = res.body[0]._id;

						chai.request(server)
							.delete('/api/threads/' + testBoard)
							.send({
								thread_id: tempThreadId,
								delete_password: 'deletepass'
							})
							.end(function (err, res) {
								assert.equal(res.text, 'success');
								done();
							});
					});
			});
	});

	test('Reporting a thread: PUT request to /api/threads/{board}', function (done) {
		chai.request(server)
			.put('/api/threads/' + testBoard)
			.send({ thread_id: threadId })
			.end(function (err, res) {
				assert.equal(res.text, 'reported');
				done();
			});
	});

	test('Creating a new reply: POST request to /api/replies/{board}', function (done) {
		chai.request(server)
			.post('/api/replies/' + testBoard)
			.send({
				thread_id: threadId,
				text: 'Test reply',
				delete_password: 'replypass'
			})
			.end(function (err, res) {
				assert.equal(res.status, 200);
				done();
			});
	});

	test('Viewing a single thread with all replies: GET request to /api/replies/{board}', function (done) {
		chai.request(server)
			.get('/api/replies/' + testBoard)
			.query({ thread_id: threadId })
			.end(function (err, res) {
				assert.equal(res.status, 200);

				assert.property(res.body, '_id');
				assert.property(res.body, 'text');
				assert.property(res.body, 'replies');

				assert.isArray(res.body.replies);

				if (res.body.replies.length > 0) {
					replyId = res.body.replies[0]._id;
				}

				done();
			});
	});

	test('Deleting a reply with the incorrect password: DELETE request to /api/replies/{board} with an invalid delete_password', function (done) {
		chai.request(server)
			.delete('/api/replies/' + testBoard)
			.send({
				thread_id: threadId,
				reply_id: replyId,
				delete_password: 'wrongpass'
			})
			.end(function (err, res) {
				assert.equal(res.text, 'incorrect password');
				done();
			});
	});

	test('Deleting a reply with the correct password: DELETE request to /api/replies/{board} with a valid delete_password', function (done) {
		chai.request(server)
			.delete('/api/replies/' + testBoard)
			.send({
				thread_id: threadId,
				reply_id: replyId,
				delete_password: 'replypass'
			})
			.end(function (err, res) {
				assert.equal(res.text, 'success');
				done();
			});
	});

	test('Reporting a reply: PUT request to /api/replies/{board}', function (done) {
		chai.request(server)
			.put('/api/replies/' + testBoard)
			.send({
				thread_id: threadId,
				reply_id: replyId
			})
			.end(function (err, res) {
				assert.equal(res.text, 'reported');
				done();
			});
	});

});
