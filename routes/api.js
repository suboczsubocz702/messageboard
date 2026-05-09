'use strict';

const { ObjectId } = require('mongodb');

const boards = {};

function createBoard(name) {
	if (!boards[name]) {
		boards[name] = [];
	}
}

module.exports = function (app) {

	app.route('/api/threads/:board')

		.post((req, res) => {
			const board = req.params.board;
			const { text, delete_password } = req.body;

			createBoard(board);

			const thread = {
				_id: new ObjectId().toString(),
				text,
				delete_password,
				created_on: new Date(),
				bumped_on: new Date(),
				reported: false,
				replies: []
			};

			boards[board].unshift(thread);

			res.send('success');
		})

		.get((req, res) => {
			const board = req.params.board;

			createBoard(board);

			const threads = boards[board]
				.slice(0, 10)
				.map(thread => ({
					_id: thread._id,
					text: thread.text,
					created_on: thread.created_on,
					bumped_on: thread.bumped_on,
					replies: thread.replies.slice(-3).map(reply => ({
						_id: reply._id,
						text: reply.text,
						created_on: reply.created_on
					})),
					replycount: thread.replies.length
				}));

			res.json(threads);
		})

		.delete((req, res) => {
			const board = req.params.board;
			const { thread_id, delete_password } = req.body;

			createBoard(board);

			const index = boards[board].findIndex(
				t => t._id === thread_id
			);

			if (index === -1) {
				return res.send('incorrect password');
			}

			if (
				boards[board][index].delete_password !== delete_password
			) {
				return res.send('incorrect password');
			}

			boards[board].splice(index, 1);

			res.send('success');
		})

		.put((req, res) => {
			const board = req.params.board;
			const { thread_id } = req.body;

			createBoard(board);

			const thread = boards[board].find(
				t => t._id === thread_id
			);

			if (thread) {
				thread.reported = true;
			}

			res.send('reported');
		});

	app.route('/api/replies/:board')

		.post((req, res) => {
			const board = req.params.board;

			const {
				thread_id,
				text,
				delete_password
			} = req.body;

			createBoard(board);

			const thread = boards[board].find(
				t => t._id === thread_id
			);

			if (!thread) {
				return res.status(404).send('thread not found');
			}

			const reply = {
				_id: new ObjectId().toString(),
				text,
				delete_password,
				created_on: new Date(),
				reported: false
			};

			thread.replies.push(reply);
			thread.bumped_on = new Date();

			res.send('success');
		})

		.get((req, res) => {
			const board = req.params.board;
			const { thread_id } = req.query;

			createBoard(board);

			const thread = boards[board].find(
				t => t._id === thread_id
			);

			if (!thread) {
				return res.status(404).send('thread not found');
			}

			res.json({
				_id: thread._id,
				text: thread.text,
				created_on: thread.created_on,
				bumped_on: thread.bumped_on,
				replies: thread.replies.map(reply => ({
					_id: reply._id,
					text: reply.text,
					created_on: reply.created_on
				}))
			});
		})

		.delete((req, res) => {
			const board = req.params.board;

			const {
				thread_id,
				reply_id,
				delete_password
			} = req.body;

			createBoard(board);

			const thread = boards[board].find(
				t => t._id === thread_id
			);

			if (!thread) {
				return res.send('incorrect password');
			}

			const reply = thread.replies.find(
				r => r._id === reply_id
			);

			if (!reply) {
				return res.send('incorrect password');
			}

			if (reply.delete_password !== delete_password) {
				return res.send('incorrect password');
			}

			reply.text = '[deleted]';

			res.send('success');
		})

		.put((req, res) => {
			const board = req.params.board;

			const {
				thread_id,
				reply_id
			} = req.body;

			createBoard(board);

			const thread = boards[board].find(
				t => t._id === thread_id
			);

			if (!thread) {
				return res.send('reported');
			}

			const reply = thread.replies.find(
				r => r._id === reply_id
			);

			if (reply) {
				reply.reported = true;
			}

			res.send('reported');
		});

};
